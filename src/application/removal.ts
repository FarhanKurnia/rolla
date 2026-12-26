import { available, printFor, visible } from "./library";
import type { Rolls } from "./rolls";
import type { Roll } from "../domain/roll";
import { imageSize } from "../platform/camera";

export async function removable(service: Rolls, roll: Roll, frames: number[]) {
  const result: number[] = [];
  for (const number of frames) {
    const frame = await service.db.frames.get({ rollId: roll.id, number });
    if (
      frame &&
      frame.originalRemovedAt === undefined &&
      available(roll).includes(number)
    )
      result.push(number);
  }
  return result;
}

export async function cleanup(
  service: Rolls,
  roll: Roll,
  frames: number[],
  mode: "cleanup" | "delete" = "cleanup",
) {
  if (!frames.length || new Set(frames).size !== frames.length)
    throw Error("Invalid selection");
  for (const n of frames) {
    const print = await printFor(service, roll, n);
    const size = await imageSize(print.image);
    if (
      size.width !== print.provenance.width ||
      size.height !== print.provenance.height
    )
      throw Error("Invalid print");
  }
  const db = service.db;
  const updated = await db.transaction(
    "rw",
    [db.rolls, db.frames, db.assets, db.prints, db.blobs, db.removals],
    async () => {
      const current = await db.rolls.get(roll.id);
      if (!current || !visible(current) || current.revision !== roll.revision)
        throw Error("Archive changed");
      const now = Date.now();
      for (const number of frames) {
        const frame = await db.frames.get({ rollId: roll.id, number });
        const print = await db.prints.get([roll.id, number]);
        if (
          !available(current).includes(number) ||
          !frame ||
          !print?.verified ||
          print.provenance.frame !== frame.operation ||
          print.provenance.original !== frame.original ||
          frame.deletedAt !== undefined
        )
          throw Error("Photo unavailable");
        if (frame.originalRemovedAt === undefined) {
          const asset = await db.assets.get(frame.original);
          if (!asset) throw Error("Original unavailable");
          if (asset.store === "opfs") await db.removals.put({ id: asset.id });
          else await db.blobs.delete(asset.id);
          await db.assets.delete(asset.id);
          frame.originalRemovedAt = now;
        }
        if (mode === "delete") {
          await db.prints.delete([roll.id, number]);
          frame.deletedAt = now;
          current.deletedNumbers = [...(current.deletedNumbers ?? []), number];
        }
        await db.frames.put(frame);
      }
      current.revision++;
      await db.rolls.put(current);
      return current;
    },
  );
  const pending = await service.finishRemovals().catch(() => 1);
  return { updated, pending };
}
