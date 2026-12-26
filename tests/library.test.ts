import { captureStamp } from "../src/platform/timeStamp";
// @vitest-environment node
import "fake-indexeddb/auto";
import { it, expect } from "vitest";
import { unzipSync } from "fflate";
import { fileBase, pack, withMetadata } from "../src/platform/exportFiles";
import { newRoll } from "../src/domain/roll";
import { recoverable } from "../src/application/export";
import { available, visible, lowStorage } from "../src/application/library";
import { RollDatabase } from "../src/persistence/database";
import { Rolls } from "../src/application/rolls";

it("hides unrevealed rolls and keeps original numbering after removal", () => {
  const roll = newRoll("r", 1, "kodak-m35", "gold-200", 0);
  roll.status = "developed";
  roll.saved = 4;
  expect(visible(roll)).toBe(false);
  roll.revealedAt = 1;
  roll.deletedNumbers = [2];
  expect(available(roll)).toEqual([1, 3, 4]);
});
it("writes local EXIF date and simulation without copying capture metadata", async () => {
  const date = new Date(2026, 11, 24, 12, 43, 9).getTime();
  expect(fileBase(date, 2, 7)).toBe("Rolla_20261224_R002_F07");
  const original = new Blob([new Uint8Array([255, 216, 255, 217])]);
  const out = withMetadata(original, date, "Simulation Kodak Gold 200");
  const data = new Uint8Array(await out.arrayBuffer());
  const view = new DataView(data.buffer);
  expect(view.getUint16(2)).toBe(0xffe1);
  expect(view.getUint16(4)).toBe(data.length - 6);
  const tiff = new DataView(data.buffer, 12);
  const exif = tiff.getUint32(30, true);
  expect(tiff.getUint16(exif + 2, true)).toBe(0x9003);
  const dateOffset = 12 + tiff.getUint32(exif + 10, true);
  expect(
    new TextDecoder().decode(data.slice(dateOffset, dateOffset + 19)),
  ).toBe("2026:12:24 12:43:09");
  expect(original.size).toBe(4);
});
it("splits bounded ZIPs and honors cancellation", async () => {
  const files = [1, 2, 3].map(
    (n) =>
      new File([new Uint8Array(120)], "Rolla_20261224_R001_F0" + n + ".jpg"),
  );
  const stop = new AbortController();
  const zip = await pack(files, 300, stop.signal);
  expect(zip).toHaveLength(3);
  for (const [i, item] of zip.entries()) {
    expect(item.size).toBeLessThanOrEqual(300);
    expect(
      Object.keys(unzipSync(new Uint8Array(await item.arrayBuffer()))),
    ).toEqual([files[i]!.name]);
  }
  stop.abort();
  await expect(pack(files, 300, stop.signal)).rejects.toThrow();
});
it("retries interrupted OPFS cleanup and treats a missing file as already removed", async () => {
  const db = new RollDatabase(crypto.randomUUID());
  const files = {
    write: async () => {},
    read: async () => undefined,
    remove: async () => {
      throw Error("busy");
    },
  };
  const service = new Rolls(db, files);
  await db.removals.put({ id: "test" });
  expect(await service.finishRemovals()).toBe(1);
  files.remove = async () => {
    throw new DOMException("missing", "NotFoundError");
  };
  expect(await service.finishRemovals()).toBe(0);
  await db.delete();
});

it("warns below either configured storage threshold, without guessing missing quota", () => {
  const m = 1024 ** 2;
  expect(lowStorage(100 * m, 1000 * m)).toBe(false);
  expect(lowStorage(99 * m, 500 * m)).toBe(true);
  expect(lowStorage(120 * m, 2000 * m)).toBe(true);
  expect(lowStorage()).toBe(false);
});
it("limits recovery to repeat failures and excludes pending reveals", () => {
  const r = newRoll("sample", 1, "kodak-m35", "gold-200", 0);
  r.status = "development_failed";
  r.job = { startedAt: 0, engine: "rolla-1", retries: 0, failed: [1] };
  expect(recoverable(r)).toBe(false);
  r.job.retries++;
  expect(recoverable(r)).toBe(true);
  r.status = "partially_developed";
  expect(recoverable(r)).toBe(false);
  r.revealedAt = 2;
  r.saved = 2;
  r.deletedNumbers = [2];
  expect(visible(r)).toBe(false);
  expect(recoverable(r)).toBe(true);
});

it("formats the capture date and local 24-hour time with leading zeros", () => {
  expect(captureStamp(new Date(2026, 11, 25, 14, 35, 59).getTime())).toBe(
    "25/12/2026 14:35",
  );
  expect(captureStamp(new Date(2026, 0, 2, 0, 4).getTime())).toBe(
    "02/01/2026 00:04",
  );
});
