import type { Rolls } from "./rolls";
import { completed, type Roll } from "../domain/roll";
import { checksum } from "../persistence/originals";
import { jpegCopy } from "../platform/copies";

export function visible(roll: Roll) {
  return (
    completed(roll) &&
    roll.revealedAt !== undefined &&
    available(roll).length > 0
  );
}
export function numbers(roll: Roll) {
  return Array.from({ length: roll.saved }, (_, i) => i + 1).filter(
    (n) => !roll.deletedNumbers?.includes(n),
  );
}
export function available(roll: Roll) {
  return numbers(roll).filter((n) => !roll.job?.failed?.includes(n));
}
export function label(roll: Roll) {
  return "Roll " + String(roll.number).padStart(3, "0");
}
export async function printFor(service: Rolls, roll: Roll, n: number) {
  const current = await service.db.rolls.get(roll.id);
  if (!current || !visible(current) || !available(current).includes(n))
    throw Error("Frame unavailable");
  const print = await service.db.prints.get([roll.id, n]);
  if (!print?.verified || (await checksum(print.image)) !== print.imageDigest)
    throw Error("Photo unavailable");
  return print;
}
export async function thumbnail(service: Rolls, roll: Roll, n: number) {
  const { db } = service;
  const current = await db.rolls.get(roll.id);
  if (!current || !visible(current) || !available(current).includes(n)) return;
  const key: [string, number] = [roll.id, n];
  const row = await db.prints.get(key);
  if (!row?.verified) return;
  if (row.thumbnail && (await checksum(row.thumbnail)) === row.thumbnailDigest)
    return row.thumbnail;
  const print = await printFor(service, current, n);
  const thumb = await jpegCopy(print.image, "thumbnail");
  const thumbnailDigest = await checksum(thumb);
  await db.prints
    .update(key, { thumbnail: thumb, thumbnailDigest })
    .catch(() => {});
  return thumb;
}
export function lowStorage(free?: number, quota?: number) {
  return (
    free !== undefined &&
    (free < 100 * 1024 * 1024 || (quota !== undefined && free < quota * 0.1))
  );
}
export async function usage(service: Rolls) {
  const { db } = service;
  const estimate = await navigator.storage?.estimate?.().catch(() => undefined);
  let originals = 0,
    developed = 0,
    thumbnails = 0;
  await db.assets.each((a) => {
    originals += a.size;
  });
  await db.prints.each((p) => {
    developed += p.image.size;
    thumbnails += p.thumbnail?.size ?? 0;
  });
  const quota = estimate?.quota,
    used = estimate?.usage;
  const free =
    quota !== undefined && used !== undefined
      ? Math.max(0, quota - used)
      : undefined;
  return {
    originals,
    developed,
    thumbnails,
    quota,
    free,
    used,
    pending: await db.removals.count(),
  };
}
