import { expect, it, vi } from "vitest";
import {
  afterSave,
  newRoll,
  preparation,
  transition,
} from "../src/domain/roll";
import { configure, framing, toggleLight } from "../src/platform/shooting";
const start = newRoll("m", 1, "kodak-m35", "gold-200", 0);
const ready = preparation.reduce(
  (roll, part) => transition(roll, { type: "prepare", part }, 1),
  start,
);
const shot = afterSave(ready, 2);
const open = { type: "openBack", id: "event", seed: "fixture" } as const;
it("requires both dry cycles in order and never uses an exposure during preparation", () => {
  expect(() => transition(start, { type: "loaded" }, 0)).toThrow();
  expect(() =>
    transition(start, { type: "prepare", part: "insert" }, 0),
  ).toThrow();
  let state = start;
  for (const part of preparation) {
    expect(() => afterSave(state, 1)).toThrow();
    state = transition(state, { type: "prepare", part }, 1);
    expect(state.saved).toBe(0);
  }
  expect(state).toMatchObject({
    status: "empty",
    session: { doorOpen: false, transport: "ready" },
  });
});
it("retains exposure timing, warning and advance debt through opening and closing", () => {
  const exposed = transition(shot, open, 300);
  expect(() => transition(exposed, { type: "advance" }, 400)).toThrow();
  expect(() => afterSave(transition(ready, open, 300), 400)).toThrow();
  expect(() => transition(exposed, open, 400)).toThrow();
  const closed = transition(exposed, { type: "closeBack" }, 600);
  expect(closed.warnedAboutLight).toBe(true);
  expect(closed.session.openings?.[0]).toMatchObject({
    durationMs: 300,
    position: 1,
    transport: "manual",
    seed: "fixture",
  });
  expect(exposed.session.openings?.[0]?.durationMs).toBeUndefined();
  expect(() => afterSave(closed, 700)).toThrow();
  expect(transition(closed, { type: "advance" }, 800).saved).toBe(1);
});
it("guards safe removal and preserves partially rewound exposure events", () => {
  const rewind = transition(
    transition(shot, { type: "finishConfirmed" }, 3),
    { type: "rewind" },
    4,
  );
  const partial = transition(
    rewind,
    { type: "rewindProgress", progress: 0.5 },
    5,
  );
  const exposed = transition(partial, open, 6);
  expect(exposed.session.openings?.[0]?.rewindProgress).toBe(0.5);
  expect(() =>
    transition(exposed, { type: "rewindProgress", progress: 1 }, 7),
  ).toThrow();
  const done = transition(partial, { type: "rewindProgress", progress: 1 }, 8);
  expect(() => transition(done, open, 9)).toThrow();
  expect(() => transition(done, { type: "removed" }, 9)).toThrow();
  const door = transition(done, { type: "unloadDoor" }, 9);
  expect(() => transition(door, { type: "removed" }, 10)).toThrow();
});
it("can expose a closed back during preparation but cannot continue until reclosed", () => {
  expect(() => transition(start, open, 1)).toThrow();
  const dry = preparation
    .slice(0, preparation.indexOf("advanceFirst"))
    .reduce(
      (roll, part) => transition(roll, { type: "prepare", part }, 1),
      start,
    );
  const opened = transition(dry, open, 2);
  const advance = { type: "prepare", part: "advanceFirst" } as const;
  expect(() => transition(opened, advance, 3)).toThrow();
  expect(
    transition(transition(opened, { type: "closeBack" }, 4), advance, 5).saved,
  ).toBe(0);
});
it("centers the crop without changing original dimensions", () => {
  expect(framing(3840, 2160, false)).toEqual({
    width: 3240,
    height: 2160,
    x: 300,
    y: 0,
  });
  expect(framing(2160, 3840, true)).toEqual({
    width: 2160,
    height: 3240,
    x: 0,
    y: 300,
  });
});
it("does not claim focus lock or torch activation when constraints are ignored", async () => {
  const track = {
    getCapabilities: () => ({
      torch: true,
      focusMode: ["manual", "continuous"],
    }),
    getSettings: () => ({ focusMode: "continuous" }),
    applyConstraints: vi.fn(),
  } as unknown as MediaStreamTrack;
  const device = await configure(track);
  expect(device.focus).toBe("Device autofocus");
  expect(device.light).toBe("Continuous torch");
  await expect(toggleLight(device, true)).rejects.toThrow();
});
