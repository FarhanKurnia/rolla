import {
  afterSave,
  completed,
  newRoll,
  transition,
  type Roll,
  type Action,
} from "../domain/roll";
import type { CameraId, FilmId } from "../profiles/registry";
import {
  RollDatabase,
  type Source,
  type Intent,
  type Frame,
} from "../persistence/database";
import { openFiles, checksum, type Files } from "../persistence/originals";

type Snapshot = Pick<Roll, "id" | "revision">;

export class Rolls {
  constructor(
    readonly db: RollDatabase,
    private files: Files | undefined,
  ) {}

  static async open() {
    const service = new Rolls(new RollDatabase(), await openFiles());
    const recovery = await service.recover();
    await service.finishRemovals();
    const active = await service.active();
    if (
      active?.camera === "olympus-mju-ii" &&
      ["empty", "shooting"].includes(active.status) &&
      !active.session.coverClosed
    ) {
      await service.change(active, { type: "cover", closed: true });
    }
    return { service, recovery };
  }

  async finishRemovals() {
    const { removals } = this.db;
    if (this.files)
      for (const { id } of await removals.toArray()) {
        try {
          await this.files.remove(id);
        } catch (e) {
          if ((e as Error)?.name !== "NotFoundError") continue;
        }
        await removals.delete(id);
      }
    return removals.count();
  }

  async latest() {
    return this.db.rolls.orderBy("number").last();
  }

  async active() {
    const roll = await this.latest();
    return roll && !completed(roll) ? roll : undefined;
  }

  start(camera: CameraId, film: FilmId) {
    return this.db.transaction("rw", this.db.rolls, async () => {
      const last = await this.latest();
      if (last && (!completed(last) || last.revealedAt === undefined))
        throw new Error("Finish active roll first");
      const roll = newRoll(
        crypto.randomUUID(),
        (last?.number ?? 0) + 1,
        camera,
        film,
        Date.now(),
      );
      await this.db.rolls.add(roll);
      return roll;
    });
  }

  private async current(snapshot: Snapshot) {
    const roll = await this.db.rolls.get(snapshot.id);
    if (!roll || completed(roll) || roll.revision !== snapshot.revision)
      throw new Error("Stale roll. Reload before retrying.");
    return roll;
  }

  async change(snapshot: Snapshot, action: Action) {
    if (
      ["develop", "complete", "acceptPartial", "failed", "retry"].includes(
        action.type,
      )
    )
      throw Error("Use the development coordinator");
    const { rolls, pending } = this.db;
    return this.db.transaction("rw", rolls, pending, async () => {
      const current = await this.current(snapshot);
      if (await pending.get(current.id))
        throw new Error("Recover pending capture first");
      const next = transition(current, action, Date.now());
      await rolls.put(next);
      return next;
    });
  }

  // A Web Lock spans OPFS writes and metadata commit. IndexedDB alone
  // serializes the Blob fallback when the browser has no Web Locks.
  private exclusive<T>(work: () => Promise<T>): Promise<T> {
    const locks = globalThis.navigator?.locks;
    return locks ? locks.request(this.db.name + ":capture", work) : work();
  }

  private async commit(intent: Intent, blob?: Blob) {
    const { frame, asset, rollId, revision } = intent;
    const { rolls, frames, assets, blobs, pending } = this.db;
    return this.db.transaction(
      "rw",
      [rolls, frames, assets, blobs, pending],
      async () => {
        const roll = await this.current({ id: rollId, revision });
        const staged = await pending.get(rollId);
        if (blob ? !!staged : staged?.asset.id !== asset.id)
          throw new Error("Capture conflict");
        const updated = afterSave(roll, Date.now());
        if (updated.saved !== frame.number)
          throw new Error("Frame sequence mismatch");
        if (blob) await blobs.add({ id: asset.id, blob });
        await assets.add(asset);
        await frames.add(frame);
        await rolls.put(updated);
        if (staged) await pending.delete(rollId);
        return frame;
      },
    );
  }

  save(snapshot: Snapshot, operation: string, source: Source) {
    return this.exclusive(async () => {
      if (!operation.trim()) throw new Error("Missing operation ID");
      const existing = await this.db.frames.get(operation);
      if (existing) {
        if (existing.rollId !== snapshot.id)
          throw new Error("Operation belongs to another roll");
        return existing;
      }
      const { blob, ...metadata } = source;
      if (
        !blob.size ||
        !blob.type.startsWith("image/") ||
        ![source.width, source.height].every(
          (n) => Number.isSafeInteger(n) && n > 0,
        )
      )
        throw new Error("Invalid capture");
      const roll = await this.current(snapshot);
      const next = afterSave(roll, Date.now());
      const original = crypto.randomUUID();
      const frame: Frame = {
        ...metadata,
        operation,
        rollId: roll.id,
        original,
        number: next.saved,
        status: "captured",
      };
      const intent: Intent = {
        rollId: roll.id,
        revision: roll.revision,
        frame,
        asset: {
          id: original,
          store: this.files ? "opfs" : "indexeddb",
          mime: blob.type,
          size: blob.size,
          createdAt: Date.now(),
          checksum: await checksum(blob),
        },
      };
      if (!this.files) return this.commit(intent, blob);
      await this.db.transaction(
        "rw",
        this.db.rolls,
        this.db.pending,
        async () => {
          await this.current(snapshot);
          await this.db.pending.add(intent);
        },
      );
      // The opaque file is staged until a verified metadata commit publishes it.
      await this.files.write(original, blob);
      const file = await this.files.read(original);
      if (
        !file ||
        file.size !== blob.size ||
        (await checksum(file)) !== intent.asset.checksum
      )
        throw new Error("Original verification failed");
      return this.commit(intent);
    });
  }

  recover() {
    return this.exclusive(async () => {
      const outcomes: Array<{
        operation: string;
        result: "committed" | "incomplete";
      }> = [];
      for (const intent of await this.db.pending.toArray()) {
        if (!this.files)
          throw new Error("OPFS unavailable. Restore access and retry.");
        const file = await this.files.read(intent.asset.id);
        const operation = intent.frame.operation;
        if (
          file &&
          file.size === intent.asset.size &&
          (await checksum(file)) === intent.asset.checksum
        ) {
          await this.commit(intent);
          outcomes.push({ operation, result: "committed" });
        } else {
          // Only an unpublished, incomplete file can be discarded here.
          if (file) await this.files.remove(intent.asset.id);
          await this.db.pending.delete(intent.rollId);
          outcomes.push({ operation, result: "incomplete" });
        }
      }
      return outcomes;
    });
  }

  async readOriginal(operation: string) {
    const frame = await this.db.frames.get(operation);
    const asset = frame && (await this.db.assets.get(frame.original));
    if (!asset) throw new Error("Missing original metadata");
    const source =
      asset.store === "opfs"
        ? await this.files?.read(asset.id)
        : (await this.db.blobs.get(asset.id))?.blob;
    if (
      !source ||
      source.size !== asset.size ||
      (await checksum(source)) !== asset.checksum
    )
      throw new Error("Missing or corrupt original");
    return source.slice(0, source.size, asset.mime);
  }
}
