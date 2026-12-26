// @vitest-environment node
import "fake-indexeddb/auto";
import Dexie from "dexie";
import { it, expect, vi } from "vitest";
import { Rolls } from "../src/application/rolls";
import { RollDatabase } from "../src/persistence/database";
import type { Files } from "../src/persistence/originals";
import { newRoll, preparation } from "../src/domain/roll";

const sample = {
  blob: new Blob(["original"], { type: "image/jpeg" }),
  width: 3,
  height: 2,
  capturedAt: 1,
  orientation: "landscape",
  crop: { x: 0, y: 0, width: 3, height: 2 },
  device: {},
  simulation: {},
};

async function setup(files?: Files) {
  const db = new RollDatabase(crypto.randomUUID());
  const service = new Rolls(db, files);
  let roll = await service.start("kodak-m35", "gold-200");
  for (const part of preparation)
    roll = await service.change(roll, { type: "prepare", part });
  return { db, service, roll };
}

it("serializes competing connections and keeps the committed operation idempotent across restart", async () => {
  const { db, service, roll } = await setup();
  const other = new Rolls(new RollDatabase(db.name), undefined);
  await expect(other.start("kodak-m35", "gold-200")).rejects.toThrow(
    "Finish active",
  );
  const results = await Promise.allSettled([
    service.save(roll, "one", sample),
    other.save(roll, "two", sample),
  ]);
  expect(results.filter((x) => x.status === "fulfilled")).toHaveLength(1);
  db.close();
  const frame = await other.db.frames.toCollection().first();
  expect(await other.save(roll, frame!.operation, sample)).toEqual(frame);
  expect(await (await other.readOriginal(frame!.operation)).text()).toBe(
    "original",
  );
  expect(await other.active()).toMatchObject({
    saved: 1,
    session: { transport: "manual" },
  });
  expect(await other.db.blobs.count()).toBe(1);
  await other.db.delete();
});

it("rolls back all metadata and blobs when a transaction fails", async () => {
  const { db, service, roll } = await setup();
  const fail = vi.spyOn(db.rolls, "put").mockImplementationOnce(() => {
    throw new DOMException("full", "QuotaExceededError");
  });
  await expect(service.save(roll, "one", sample)).rejects.toThrow("full");
  fail.mockRestore();
  expect(await service.active()).toEqual(roll);
  expect(await db.frames.count()).toBe(0);
  expect(await db.assets.count()).toBe(0);
  expect(await db.blobs.count()).toBe(0);
  await db.delete();
});

it.each(["missing", "truncated", "valid"])(
  "reconciles a %s staged file after interruption",
  async (state) => {
    let file: Blob | undefined;
    const files: Files = {
      async write(_, blob) {
        file =
          state === "valid"
            ? blob
            : state === "truncated"
              ? blob.slice(0, 2)
              : undefined;
        throw new Error("interrupted");
      },
      async read() {
        return file;
      },
      async remove() {
        file = undefined;
      },
    };
    const { db, service, roll } = await setup(files);
    await expect(service.save(roll, "one", sample)).rejects.toThrow(
      "interrupted",
    );
    expect(await service.active()).toEqual(roll);
    await expect(
      service.change(roll, {
        type: "select",
        camera: "kodak-m35",
        film: "portra-400",
      }),
    ).rejects.toThrow("pending");
    db.close();
    const resumed = new Rolls(new RollDatabase(db.name), files);
    expect(await resumed.recover()).toEqual([
      {
        operation: "one",
        result: state === "valid" ? "committed" : "incomplete",
      },
    ]);
    expect(await resumed.recover()).toEqual([]);
    expect((await resumed.active())?.saved).toBe(state === "valid" ? 1 : 0);
    if (state === "valid") {
      file = undefined;
      await expect(resumed.readOriginal("one")).rejects.toThrow("Missing");
    } else expect(file).toBeUndefined();
    await resumed.db.delete();
  },
);

it("upgrades v1 records without losing their selection", async () => {
  const name = crypto.randomUUID();
  const legacy = new Dexie(name);
  legacy.version(1).stores({
    rolls: "id,&number",
    frames: "operation,&[rollId+number],&original",
    assets: "id",
    blobs: "id",
  });
  await legacy.table("rolls").add({
    ...newRoll("r", 1, "kodak-m35", "tri-x-400", 1),
    revision: undefined,
  });
  legacy.close();
  const db = new RollDatabase(name);
  expect(await db.rolls.get("r")).toMatchObject({
    revision: 0,
    film: "tri-x-400",
  });
  expect(await db.pending.count()).toBe(0);
  await db.delete();
});
