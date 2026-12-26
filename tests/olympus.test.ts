import { it, expect } from "vitest";
import {
  transition,
  afterSave,
  newRoll,
  olympusPreparation,
  type Roll,
} from "../src/domain/roll";
import { motor, displayCount } from "../src/features/olympus/transport";
import { flashOptions, spotGain } from "../src/features/olympus/meter";

function resume(r: Roll) {
  return transition(structuredClone(r), motor(r)!, 10);
}

it("resumes auto transport up to frame 36 and pauses for a risky open back", () => {
  const r = newRoll("mju", 1, "olympus-mju-ii", "gold-200", 0);
  expect(() => transition(r, { type: "loaded" }, 0)).toThrow();
  let current = resume(
    olympusPreparation.reduce(
      (prev, part) => transition(prev, { type: "prepare", part }, 1),
      r,
    ),
  );
  expect(displayCount(current)).toBe("");
  current = transition(current, { type: "cover", closed: false }, 2);
  for (let i = 1; i <= 36; i++) {
    expect(displayCount(current)).toBe(String(i));
    current = afterSave(current, 3);
    expect(() => afterSave(current, 4)).toThrow();
    current = resume(current);
  }
  expect(current.status).toBe("rewinding");
  current = transition(
    resume(current),
    { type: "openBack", id: "open", seed: "leak" },
    11,
  );
  expect(motor(current)).toBeUndefined();
  expect(() =>
    transition(current, { type: "rewindProgress", progress: 1 }, 12),
  ).toThrow();
  current = transition(current, { type: "closeBack" }, 13);
  while (motor(current)) current = resume(current);
  expect(displayCount(current)).toBe("E");
  expect(() => transition(current, { type: "removed" }, 14)).toThrow();
  expect(
    transition(
      transition(current, { type: "unloadDoor" }, 15),
      { type: "removed" },
      16,
    ).status,
  ).toBe("closed");
});
it("limits requests to supported flash modes and bounds simulated spot gain", () => {
  expect(flashOptions(undefined)).toEqual([]);
  expect(flashOptions({ lightModes: ["off", "flash"] })).toEqual([
    "off",
    "flash",
  ]);
  expect([0, 128, 255].map(spotGain)).toEqual([1.45, 1, 0.65]);
});
