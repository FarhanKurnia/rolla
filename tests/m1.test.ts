import { expect, it, vi } from "vitest";
import {
  newRoll,
  m1Preparation,
  transition,
  afterSave,
  type Roll,
} from "../src/domain/roll";
import { instruction } from "../src/features/m1/mechanics";
import { configure } from "../src/platform/shooting";
import { respond } from "../src/rendering/response";
import type { Plan } from "../src/rendering/plan";
const initial = newRoll("m1", 1, "fujica-m1", "c200", 1);
function prepare(r = initial) {
  for (const part of m1Preparation) {
    const action = instruction(r)!.action;
    expect(action).toEqual({ type: "prepare", part });
    expect(() => afterSave(r, 0)).toThrow();
    r = transition(r, action, 1);
  }
  return r;
}
it("restores old M1 selections and prepares frame one without a capture", () => {
  const r = prepare({ ...initial, advance: "unknown" } as unknown as Roll);
  expect(r).toMatchObject({
    saved: 0,
    status: "empty",
    advance: "manual",
    session: { transport: "ready", doorOpen: false },
  });
  expect(afterSave(r, 2).session.transport).toBe("manual");
  expect(() =>
    transition(initial, { type: "prepare", part: "advanceFirst" }, 1),
  ).toThrow();
});
it("requires winding, protects the 36-frame limit and releases the cartridge only after rewind", () => {
  let r = prepare();
  for (let i = 0; i < 36; i++) {
    if (i > 0) r = transition(r, { type: "advance" }, i);
    r = afterSave(r, i);
    expect(() => afterSave(r, i)).toThrow();
  }
  expect(r.status).toBe("full");
  expect(() => transition(r, { type: "liftCrank" }, 38)).toThrow();
  for (let i = 0; i < 8; i++) r = transition(r, instruction(r)!.action, 39 + i);
  expect(r).toMatchObject({
    saved: 36,
    status: "closed",
    session: { transport: "removed" },
  });
});
it("applies the saved weather simulation without M35 shadow or radial losses", () => {
  const sample = (weather: string, level: number) => {
    const recipe = {
      camera: "fujica-m1",
      simulation: { weather },
      film: "c200",
      filmVersion: 1,
      seed: 23,
      width: 30,
      height: 20,
      effects: [],
    } as unknown as Plan;
    const data = new Uint8ClampedArray(2400).fill(128);
    respond(data, 0, recipe, level);
    return data;
  };
  expect(sample("sun", 0)).toEqual(sample("sun", 1));
  expect(sample("sun", 0.5)[0]!).toBeLessThan(sample("cloud", 0.5)[0]!);
});
it("leaves phone focus settings alone for the M1", async () => {
  const track = {
    getCapabilities: () => ({ focusMode: ["manual", "continuous"] }),
    getSettings: () => ({ focusDistance: 1 }),
    applyConstraints: vi.fn(),
  } as unknown as MediaStreamTrack;
  const result = await configure(track, "device");
  expect(result.focus).toBe("Device focus");
  expect(track.applyConstraints).not.toHaveBeenCalled();
});

it("only allows the two simulated weather settings, and blocks changes with an exposed back", () => {
  const r = prepare();
  const sun = { type: "weather", value: "sun" } as const;
  expect(() => transition(initial, sun, 0)).toThrow();
  expect(() =>
    transition(
      r,
      {
        type: "weather",
        value: "flash",
      } as unknown as import("../src/domain/roll").Action,
      1,
    ),
  ).toThrow();
  const set = transition(r, sun, 1);
  const opened = transition(set, { type: "openBack", id: "a", seed: "a" }, 2);
  expect(() => transition(opened, sun, 3)).toThrow();
  expect(transition(opened, { type: "closeBack" }, 4).session.weather).toBe(
    "sun",
  );
});
