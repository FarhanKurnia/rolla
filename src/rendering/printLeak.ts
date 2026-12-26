import type { Roll } from "../domain/roll";
import { leak, seedFor } from "./plan";

export type PrintLeak = {
  version: 1;
  frame: number;
  edge: "left" | "right" | "top" | "bottom";
  position: number;
  width: number;
  length: number;
  amount: number;
  green: number;
  strong: boolean;
};

// Repeatable artistic choices from a per-job seed. Door exposures take precedence.
export function leakSchedule(roll: Roll, stored: ReadonlySet<number>) {
  const frames = Array.from({ length: roll.saved }, (_, i) => i + 1);
  const event = roll.job?.printLight;
  if (!event) return { frames, target: 0, choose: () => undefined };
  if (event.version !== 1 || !event.seed)
    throw Error("Unsupported print light");
  const random = (key: string) => seedFor(event.seed + ":" + key) / 4294967296;
  const min = roll.saved === 36 ? 2 : 1;
  const max = Math.ceil(roll.saved / 6);
  const target = min + Math.floor(random("count") * (max - min + 1));
  const opened = new Set(
    frames.filter((n) => roll.session.openings?.some((e) => leak(e, n))),
  );
  // Verify existing prints first. A failed candidate leaves its slot available.
  const priority = (n: number) => (stored.has(n) ? 0 : opened.has(n) ? 1 : 2);
  // Fisher-Yates keeps adjacent frame numbers from receiving correlated ranks.
  for (let i = frames.length - 1; i > 0; i--) {
    const j = Math.floor(random("shuffle-" + i) * (i + 1));
    [frames[i], frames[j]] = [frames[j]!, frames[i]!];
  }
  frames.sort((a, b) => priority(a) - priority(b));
  const edges = ["left", "right", "top", "bottom"] as const;
  function choose(n: number, used: number): PrintLeak | undefined {
    if (used >= target || opened.has(n) || stored.has(n)) return;
    const sample = (name: string) => random(n + ":" + name);
    const strong =
      used === Math.floor(random("accent-slot") * target) &&
      random("accent") < 0.25;
    return {
      version: 1,
      frame: n,
      edge: edges[Math.floor(sample("edge") * 4)]!,
      position: 0.08 + 0.84 * sample("position"),
      width: (strong ? 0.14 : 0.075) + sample("width") * 0.07,
      length: 0.23 + 0.42 * sample("length"),
      amount: strong
        ? 0.32 + 0.12 * sample("amount")
        : 0.105 + 0.095 * sample("amount"),
      green: 0.22 + 0.48 * sample("color"),
      strong,
    };
  }
  return { frames, target, choose };
}

// A soft, uneven band near one edge. The center of the image stays clear.
export function intensity(light: PrintLeak, x: number, y: number) {
  const across =
    light.edge === "left"
      ? x
      : light.edge === "right"
        ? 1 - x
        : light.edge === "top"
          ? y
          : 1 - y;
  if (across >= light.width * 2) return 0;
  const along = light.edge === "left" || light.edge === "right" ? y : x;
  const falloff = (along - light.position) / light.length;
  const edge =
    across /
    (light.width * (0.91 + 0.09 * Math.cos(14 * along + light.position * 7)));
  const taper = 1 - (across / (light.width * 2)) ** 2;
  return (
    light.amount * taper * taper * Math.exp(-edge * edge - falloff * falloff)
  );
}
