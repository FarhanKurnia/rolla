import {
  completed,
  minimumDevelopmentMs,
  transition,
  type Roll,
} from "../domain/roll";
import type { Print } from "../persistence/database";
import { checksum } from "../persistence/originals";
import { imageSize } from "../platform/camera";
import { developmentRecipe } from "../profiles/recipes";

import { leakSchedule, type PrintLeak } from "../rendering/printLeak";
import { renderFrame } from "../rendering";
import type { Rolls } from "./rolls";

export function supported(roll: Roll) {
  try {
    const stock = developmentRecipe(roll);
    return !roll.job || roll.job.engine === stock.engine;
  } catch {
    return false;
  }
}
export function remaining(roll: Roll) {
  return Math.max(
    0,
    (roll.job?.startedAt ?? Date.now()) +
      minimumDevelopmentMs(roll) -
      Date.now(),
  );
}
export class Development {
  constructor(private service: Rolls) {}
  private get db() {
    return this.service.db;
  }

  private async current(roll: Roll) {
    const current = await this.db.rolls.get(roll.id);
    if (!current || current.revision !== roll.revision)
      throw Error("Roll changed in another tab");
    return current;
  }
  async command(
    roll: Roll,
    command:
      "develop" | "retry" | "reveal" | "acceptPartial" | "complete" | "failed",
    failed: number[] = [],
  ) {
    const { rolls, prints } = this.db;
    return this.db.transaction("rw", rolls, prints, async () => {
      const current = await this.current(roll);
      if (!supported(current) || current.saved < 1)
        throw Error("Unsupported roll");
      const keys = await prints
        .where("rollId")
        .equals(current.id)
        .primaryKeys();
      const count = keys.length;
      const missing = Array.from(
        { length: current.saved },
        (_, i) => i + 1,
      ).filter((n) => !keys.some((k) => k[1] === n));
      if (missing.length + count !== current.saved)
        throw Error("Unexpected frame numbers");
      if (
        command === "complete" ||
        command === "acceptPartial" ||
        command === "reveal"
      ) {
        for (const key of keys) {
          const print = await prints.get(key);
          if (!print?.verified) throw Error("Unverified result");
        }
        if (
          command !== "complete" &&
          JSON.stringify(missing) !== JSON.stringify(current.job?.failed ?? [])
        )
          throw Error("Result set changed");
      }
      let next: Roll;
      if (command === "reveal") {
        if (!completed(current) || current.revealedAt !== undefined || !count)
          throw Error("Envelope unavailable");
        next = {
          ...current,
          revision: current.revision + 1,
          revealedAt: Date.now(),
        };
      } else {
        if (
          command === "failed" &&
          (!failed.length || JSON.stringify(missing) !== JSON.stringify(failed))
        )
          throw Error("Invalid failures");
        next = transition(
          current,
          command === "develop"
            ? {
                type: command,
                engine: developmentRecipe(current).engine,
              }
            : command === "complete" || command === "acceptPartial"
              ? { type: command, verified: count }
              : { type: command },
          Date.now(),
        );
        if (command === "develop" && next.job)
          next.job.printLight = { version: 1, seed: crypto.randomUUID() };
        if (command === "failed" && next.job) next.job.failed = failed;
      }
      await rolls.put(next);
      return next;
    });
  }
  private async process(roll: Roll, number: number, printLeak?: PrintLeak) {
    const key: [string, number] = [roll.id, number];
    const { frames, prints, rolls } = this.db;
    const frame = await frames.get({ rollId: roll.id, number });
    if (!frame) throw Error("Missing capture");
    let stored = await prints.get(key);
    if (!stored) {
      const source = await this.service.readOriginal(frame.operation);
      const result = await renderFrame({ roll, frame, source, printLeak });
      const size = await imageSize(result.image);
      const thumb = await imageSize(result.thumbnail);
      if (
        size.width !== result.provenance.width ||
        size.height !== result.provenance.height ||
        !thumb.width ||
        !thumb.height
      )
        throw Error("Invalid output");
      const print: Print = {
        ...result,
        rollId: roll.id,
        number,
        createdAt: Date.now(),
        imageDigest: await checksum(result.image),
        thumbnailDigest: await checksum(result.thumbnail),
      };
      await this.db.transaction("rw", rolls, prints, async () => {
        await this.current(roll);
        if (!(await prints.get(key))) await prints.add(print);
      });
      stored = await prints.get(key);
    }
    if (!stored) throw Error("Result missing");
    const p = stored.provenance;
    if (
      p.frame !== frame.operation ||
      p.original !== frame.original ||
      p.engine !== roll.job?.engine ||
      p.film !== roll.film ||
      p.filmVersion !== roll.filmVersion ||
      p.camera !== roll.camera ||
      p.cameraVersion !== roll.cameraVersion ||
      (await checksum(stored.image)) !== stored.imageDigest ||
      (await checksum(stored.thumbnail)) !== stored.thumbnailDigest
    ) {
      await this.db.transaction("rw", rolls, prints, async () => {
        await this.current(roll);
        await prints.delete(key);
      });
      throw Error("Unverified result");
    }
    if (!stored.verified)
      await this.db.transaction("rw", rolls, prints, async () => {
        await this.current(roll);
        await prints.update(key, { verified: true });
      });
    return !!p.printLeak || !!p.effects?.length;
  }
  async run(roll: Roll, signal: AbortSignal, progress: (n: number) => void) {
    const work = async () => {
      const current = await this.current(roll);
      if (current.status !== "developing" || !supported(current))
        throw Error("Roll unavailable");
      const failed: number[] = [];
      let verified = 0;
      const keys = await this.db.prints
        .where("rollId")
        .equals(current.id)
        .primaryKeys();
      const schedule = leakSchedule(
        current,
        new Set(keys.map((key) => key[1])),
      );
      let exposed = 0;
      for (const number of schedule.frames) {
        signal.throwIfAborted();
        try {
          if (
            await this.process(
              current,
              number,
              schedule.choose(number, exposed),
            )
          )
            exposed++;
          verified++;
        } catch (error) {
          if ((error as Error)?.name === "QuotaExceededError") throw error;
          await this.current(roll);
          failed.push(number);
        }
        progress(verified);
      }
      signal.throwIfAborted();
      if (failed.length)
        return this.command(
          roll,
          "failed",
          failed.sort((a, b) => a - b),
        );
      return current;
    };
    return navigator.locks
      ? navigator.locks.request(this.db.name + ":develop", { signal }, work)
      : work();
  }
  async sheet(roll: Roll) {
    const current = await this.current(roll);
    if (!completed(current) || current.revealedAt === undefined)
      throw Error("Still sealed");
    const items: Array<{ number: number; thumbnail?: Blob }> = [];
    for (let number = 1; number <= current.saved; number++) {
      const row = await this.db.prints.get([roll.id, number]);
      if (
        row?.verified &&
        (await checksum(row.thumbnail)) === row.thumbnailDigest
      )
        items.push({ number, thumbnail: row.thumbnail });
      else items.push({ number });
    }
    return items;
  }
}
