import { expect, it } from "vitest";
import {
  preparation,
  olympusPreparation,
  newRoll,
  transition,
  afterSave,
  type Action,
} from "../src/domain/roll";
import { cameras, films, select } from "../src/profiles/registry";

const initial = newRoll("test", 1, "kodak-m35", "gold-200", 0);
const ready = preparation.reduce(
  (roll, part) => transition(roll, { type: "prepare", part }, 1),
  initial,
);
const shot = afterSave(ready, 2);

it("registers the approved profiles and requires M1 preparation before shooting", () => {
  expect(Object.keys(cameras)).toHaveLength(3);
  expect(Object.keys(films)).toHaveLength(6);
  expect(select("fujica-m1", "c200").advance).toBe("manual");
  expect(() =>
    transition(newRoll("id", 2, "fujica-m1", "c200", 0), { type: "loaded" }, 1),
  ).toThrow();
});

it("allows changes before saving, resets preparation and locks selection after saving", () => {
  const action: Action = {
    type: "select",
    camera: "olympus-mju-ii",
    film: "hp5-plus-400",
  };
  const selected = transition(ready, action, 2);
  expect(selected).toMatchObject({
    status: "loading",
    saved: 0,
    filmVersion: 2,
    cameraVersion: 1,
  });
  const closed = olympusPreparation.reduce(
    (r, part) => transition(r, { type: "prepare", part }, 3),
    selected,
  );
  const olympus = transition(closed, { type: "loaded" }, 3);
  expect(() => afterSave(olympus, 4)).toThrow();
  expect(
    afterSave(transition(olympus, { type: "cover", closed: false }, 4), 5)
      .session.transport,
  ).toBe("automatic");
  expect(() => transition(shot, action, 6)).toThrow();
});

it("guards preparation, manual advance and frame 37", () => {
  expect(() => afterSave(initial, 0)).toThrow();
  expect(() => afterSave(shot, 3)).toThrow();
  let r = shot;
  for (let i = 2; i <= 36; i++) {
    r = afterSave(transition(r, { type: "advance" }, i), i);
    expect(r.saved).toBe(i);
  }
  expect(r.status).toBe("full");
  expect(() => afterSave(r, 40)).toThrow();
  expect(() => transition(r, { type: "advance" }, 40)).toThrow();
  expect(transition(r, { type: "rewind" }, 41).status).toBe("rewinding");
});

it("enforces rewind and release gates, preserving the original job clock and version", () => {
  const second = afterSave(transition(shot, { type: "advance" }, 3), 4);
  const early = transition(second, { type: "finishConfirmed" }, 5);
  expect(() => afterSave(early, 6)).toThrow();
  const winding = transition(early, { type: "rewind" }, 6);
  expect(() => transition(winding, { type: "removed" }, 7)).toThrow();
  const closed = transition(
    transition(
      transition(
        transition(winding, { type: "rewindProgress", progress: 1 }, 8),
        { type: "unloadDoor" },
        8,
      ),
      { type: "liftCrank" },
      8,
    ),
    { type: "removed" },
    9,
  );
  const developing = transition(
    closed,
    { type: "develop", engine: "test-v1" },
    100,
  );
  for (const saved of [1, 36]) {
    const batch = { ...developing, saved };
    const finish = { type: "complete", verified: saved } as const;
    const deadline = 100 + saved * 1000;
    expect(() => transition(batch, finish, deadline - 1)).toThrow();
    expect(transition(batch, finish, deadline).status).toBe("developed");
  }
  const done: Action = { type: "complete", verified: 2 };
  expect(() => transition(developing, done, 2099)).toThrow();
  expect(transition(developing, done, 2100).status).toBe("developed");
  const partial: Action = { type: "acceptPartial", verified: 1 };
  const failed = transition(developing, { type: "failed" }, 101);
  expect(() => transition(failed, partial, 40000)).toThrow();
  const retry = transition(failed, { type: "retry" }, 200);
  expect(retry.job).toEqual({ engine: "test-v1", startedAt: 100, retries: 1 });
  const failedAgain = transition(retry, { type: "failed" }, 210);
  expect(() => transition(failedAgain, partial, 2099)).toThrow();
  expect(() =>
    transition(failedAgain, { type: "acceptPartial", verified: 0 }, 40000),
  ).toThrow();
  expect(transition(failedAgain, partial, 2100).status).toBe(
    "partially_developed",
  );
});
