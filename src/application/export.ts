import type { Rolls } from "./rolls";
import type { Roll } from "../domain/roll";
import { printFor } from "./library";
import { jpegCopy } from "../platform/copies";
import { fileBase, withMetadata } from "../platform/exportFiles";
import { cameras, films } from "../profiles/registry";

export type ExportOptions = {
  date: "capture" | "development";
  maxBytes: number;
};
export async function prepare(
  service: Rolls,
  roll: Roll,
  frames: number[],
  options: ExportOptions,
  signal: AbortSignal,
  progress: (count: number) => void,
) {
  const files: File[] = [];
  if (!frames.length || new Set(frames).size !== frames.length)
    throw Error("Choose photos first.");
  const sorted = frames.slice().sort((a, b) => a - b);
  for (const n of sorted) {
    signal.throwIfAborted();
    const { image, provenance } = await printFor(service, roll, n);
    const { capturedAt } = provenance;
    const date = options.date === "capture" ? capturedAt : roll.developedAt;
    if (!date || !capturedAt) throw Error("Photo date unavailable.");
    const name = fileBase(date, roll.number, n) + ".jpg";
    signal.throwIfAborted();
    const copy = await jpegCopy(image, "developed", capturedAt);
    const description =
      "Rolla simulation | " +
      cameras[roll.camera].name +
      " | " +
      films[roll.film].name +
      " | Film ISO " +
      films[roll.film].iso;
    const output = withMetadata(copy, capturedAt, description);
    signal.throwIfAborted();
    files.push(
      new File([output], name, {
        type: "image/jpeg",
        lastModified: capturedAt,
      }),
    );
    progress(files.length);
  }
  return files;
}

export function recoverable(roll: Roll) {
  return (
    !!roll.job?.retries &&
    !!roll.job.failed?.length &&
    (roll.status === "development_failed" ||
      (roll.status === "partially_developed" && roll.revealedAt !== undefined))
  );
}

export async function recoveryCopy(service: Rolls, rollId: string, n: number) {
  const { db } = service;
  const roll = await db.rolls.get(rollId);
  if (!roll || !recoverable(roll) || !roll.job?.failed?.includes(n))
    throw Error("Recovery unavailable");
  const frame = await db.frames.get({ rollId, number: n });
  if (
    !frame ||
    frame.deletedAt !== undefined ||
    frame.originalRemovedAt !== undefined ||
    (await db.prints.get([rollId, n]))
  )
    throw Error("No eligible source");
  const source = await service.readOriginal(frame.operation);
  const copy = await jpegCopy(source, "recovery");
  const current = await db.rolls.get(rollId);
  if (!current || current.revision !== roll.revision)
    throw Error("Roll changed");
  return new File(
    [copy],
    fileBase(frame.capturedAt, roll.number, n) + "_recovery.jpg",
    { type: "image/jpeg" },
  );
}
