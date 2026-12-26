import { expect, it } from "vitest";
import { newRoll, type Roll } from "../src/domain/roll";
import { leakSchedule, intensity } from "../src/rendering/printLeak";

function sample(saved: number, seed: string): Roll {
  return {
    ...newRoll("test", 1, "kodak-m35", "gold-200", 0),
    saved,
    job: {
      startedAt: 0,
      engine: "rolla-6",
      retries: 0,
      printLight: { version: 1, seed },
    },
  };
}
it("scales a repeatable selection with roll length and varies edge, color and strength", () => {
  const counts = new Set<number>(),
    edges = new Set<string>();
  let accents = 0;
  for (let i = 0; i < 200; i++) {
    const roll = sample(36, "sample-" + i);
    const { frames, target, choose } = leakSchedule(roll, new Set());
    expect(new Set(frames).size).toBe(36);
    const picks = frames
      .map((n, index) => choose(n, index))
      .filter((x) => x !== undefined);
    expect(picks.length).toBe(target);
    expect(picks.filter((x) => x.strong).length).toBeLessThanOrEqual(1);
    accents += picks.filter((x) => x.strong).length;
    counts.add(picks.length);
    for (const effect of picks) {
      edges.add(effect.edge);
      expect(intensity(effect, 0.5, 0.5)).toBe(0);
      expect(effect.amount).toBeLessThanOrEqual(effect.strong ? 0.44 : 0.2);
      expect(effect.amount).toBeGreaterThanOrEqual(
        effect.strong ? 0.32 : 0.105,
      );
    }
    const again = leakSchedule(structuredClone(roll), new Set());
    expect(again.frames).toEqual(frames);
    expect(again.choose(frames[0]!, 0)).toEqual(picks[0]);
  }
  expect(counts).toEqual(new Set([2, 3, 4, 5, 6]));
  expect(edges.size).toBe(4);
  expect(accents).toBeGreaterThan(20);
  expect(accents).toBeLessThan(80);
  for (let n = 1; n < 36; n++) {
    const { target } = leakSchedule(sample(n, "short" + n), new Set());
    expect(target).toBeGreaterThanOrEqual(1);
    expect(target).toBeLessThanOrEqual(Math.ceil(n / 6));
  }
});
it("counts actual exposures once, skips their neighbors and leaves old jobs alone", () => {
  const roll = sample(6, "door");
  const event = {
    id: "door",
    position: 3,
    transport: "manual",
    rewindProgress: 0,
    openedAt: 1,
    durationMs: 100,
    seed: "old",
    version: 1,
  } as const;
  roll.session.openings = [event, event];
  const { frames, choose } = leakSchedule(roll, new Set());
  expect(frames.slice(0, 3).sort()).toEqual([2, 3, 4]);
  expect(frames.every((n, i) => !choose(n, i))).toBe(true);
  delete roll.job!.printLight;
  expect(leakSchedule(roll, new Set()).target).toBe(0);
});
