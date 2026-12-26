// @vitest-environment node
import "fake-indexeddb/auto";
import { afterEach, expect, it, vi } from "vitest";
import { Rolls } from "../src/application/rolls";
import { Development } from "../src/application/development";
import { RollDatabase } from "../src/persistence/database";
import { newRoll, type Roll } from "../src/domain/roll";
import { renderFrame } from "../src/rendering";
import { checksum } from "../src/persistence/originals";

vi.mock("../src/platform/camera", () => ({
  imageSize: async () => ({ width: 3, height: 2 }),
}));
vi.mock("../src/rendering", () => ({
  renderFrame: vi.fn(async ({ frame, roll, printLeak }) => {
    const image = new Blob(["developed-" + frame.number], {
      type: "image/jpeg",
    });
    return {
      image,
      thumbnail: image,
      provenance: {
        printLeak,
        width: 3,
        height: 2,
        engine: roll.job.engine,
        frame: frame.operation,
        original: frame.original,
        camera: roll.camera,
        cameraVersion: 1,
        film: roll.film,
        filmVersion: roll.filmVersion,
      },
    };
  }),
}));
afterEach(() => {
  vi.restoreAllMocks();
  vi.clearAllMocks();
});
async function setup() {
  const db = new RollDatabase(crypto.randomUUID());
  const service = new Rolls(db, undefined);
  const lab = new Development(service);
  const closed: Roll = {
    ...newRoll("test", 1, "kodak-m35", "gold-200", 1),
    status: "closed",
    saved: 2,
  };
  await db.rolls.add(closed);
  for (const n of [1, 2]) {
    const id = "img" + n;
    const blob = new Blob([id], { type: "image/jpeg" });
    await db.frames.add({
      operation: id,
      rollId: "test",
      number: n,
      original: id,
      status: "captured",
      width: 3,
      height: 2,
      orientation: "landscape",
      crop: { x: 0, y: 0, width: 3, height: 2 },
      simulation: {},
      device: {},
      capturedAt: 0,
    });
    await db.blobs.add({ id, blob });
    await db.assets.add({
      id,
      store: "indexeddb",
      mime: blob.type,
      size: blob.size,
      checksum: await checksum(blob),
      createdAt: 0,
    });
  }
  return { db, lab, closed, service };
}
it("resumes after the first checkpoint, verifies stored results and enforces one reveal", async () => {
  const { db, service, lab, closed } = await setup();
  const roll = await lab.command(closed, "develop");
  await expect(lab.command(closed, "develop")).rejects.toThrow();
  const controller = new AbortController();
  await expect(
    lab.run(roll, controller.signal, (n) => {
      if (n === 1) controller.abort();
    }),
  ).rejects.toThrow();
  expect(await db.prints.count()).toBe(1);
  const restarted = new Development(service);
  await restarted.run(roll, new AbortController().signal, () => {});
  expect(renderFrame).toHaveBeenCalledTimes(2);
  await expect(restarted.command(roll, "complete")).rejects.toThrow();
  vi.spyOn(Date, "now").mockReturnValue(roll.job!.startedAt + 2000);
  const ready = await restarted.command(roll, "complete");
  await expect(lab.sheet(ready)).rejects.toThrow();
  await expect(service.start("kodak-m35", "gold-200")).rejects.toThrow();
  const opened = await restarted.command(ready, "reveal");
  await expect(lab.command(opened, "reveal")).rejects.toThrow();
  expect(await lab.sheet(opened)).toHaveLength(2);
  expect(await (await service.readOriginal("img1")).text()).toBe("img1");
  expect((await service.start("kodak-m35", "gold-200")).number).toBe(2);
  await db.delete();
});
it("retries a damaged checkpoint without rerendering the successful frame", async () => {
  const { db, lab, closed } = await setup();
  const active = await lab.command(closed, "develop");
  const run = (r: Roll) => lab.run(r, new AbortController().signal, () => {});
  await run(active);
  await db.prints.update([active.id, 1], { imageDigest: "invalid" });
  const failed = await run(active);
  expect(failed.job?.failed).toEqual([1]);
  const retried = await lab.command(failed, "retry");
  expect(retried.job?.startedAt).toBe(active.job?.startedAt);
  await run(retried);
  expect(renderFrame).toHaveBeenCalledTimes(3);
  expect(await db.prints.count()).toBe(2);
  await db.delete();
});
it("rejects unsupported M35 versions and retains imported rolls unchanged", async () => {
  const { service, db, lab, closed } = await setup();
  await db.rolls.update(closed.id, { film: "portra-400", filmVersion: 99 });
  await expect(lab.command(closed, "develop")).rejects.toThrow("Unsupported");
  expect((await service.latest())?.film).toBe("portra-400");
  await db.delete();
  const fresh = new RollDatabase(crypto.randomUUID());
  await expect(
    new Rolls(fresh, undefined).start("kodak-m35", "c200"),
  ).resolves.toMatchObject({ film: "c200", filmVersion: 2 });
  await fresh.delete();
});

it("resumes a v1 development job without switching the film or engine", async () => {
  const { closed, db, lab } = await setup();
  const old: Roll = { ...closed, filmVersion: 1 };
  await db.rolls.put(old);
  const started = await lab.command(old, "develop");
  expect(started.job?.engine).toBe("rolla-1");
  const result = await lab.run(started, new AbortController().signal, () => {});
  expect(result.status).toBe("developing");
  expect((await db.prints.get([old.id, 1]))?.provenance).toMatchObject({
    filmVersion: 1,
    engine: "rolla-1",
  });
  await db.delete();
});

it.each([
  "ultramax-400",
  "portra-400",
  "c200",
  "tri-x-400",
  "hp5-plus-400",
] as const)(
  "develops a stored %s v1 roll with its selected profile",
  async (film) => {
    const { closed, db, lab } = await setup();
    const roll: Roll = { ...closed, film, filmVersion: 1 };
    await db.rolls.put(roll);
    const active = await lab.command(roll, "develop");
    await lab.run(active, new AbortController().signal, () => {});
    expect((await db.prints.get([roll.id, 1]))?.provenance).toMatchObject({
      film,
      filmVersion: 1,
      engine: "rolla-3",
    });
    await db.delete();
  },
);

it("moves a failed candidate to a surviving frame without duplicating the accent on retry", async () => {
  const { db, lab, closed } = await setup();
  const current = await lab.command(closed, "develop");
  const run = (r: Roll) => lab.run(r, new AbortController().signal, () => {});
  vi.mocked(renderFrame).mockRejectedValueOnce(new Error("Unreadable frame"));
  const partial = await run(current);
  expect(partial.job?.failed).toHaveLength(1);
  const [survivor] = await db.prints.toArray();
  const effect = survivor!.provenance.printLeak;
  expect(effect?.frame).toBe(survivor!.number);
  const again = await lab.command(partial, "retry");
  expect(again.job?.printLight).toEqual(current.job?.printLight);
  await run(again);
  const results = await db.prints.toArray();
  expect(
    results.map((row) => row.provenance.printLeak).filter(Boolean),
  ).toEqual([effect]);
  expect(results).toHaveLength(2);
  await db.delete();
});
