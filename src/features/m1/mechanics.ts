import { m1Preparation, type Roll, type Action } from "../../domain/roll";
export const points = {
  latch: ["Rear", 7, 54],
  crank: ["Top", 17, 52],
  insert: ["Open", 13, 51],
  hook: ["Open", 55, 50],
  align: ["Open", 36, 32],
  door: ["Open", 81, 49],
  wheel: ["Rear", 69, 27],
  press: ["Top", 72, 43],
  release: ["Base", 72, 40],
  turn: ["Top", 17, 52],
  finder: ["Rear", 28, 21],
  ring: ["Top", 47, 28],
} as const;
export type Part = keyof typeof points;
export type View = (typeof points)[Part][0] | "Front";
type Step = { part: Part; label: string; hint: string; action: Action };
const loading: Record<(typeof m1Preparation)[number], [Part, string, string]> =
  {
    unlatch: ["latch", "Open back", "Release the side latch at the strap end."],
    lift: [
      "crank",
      "Lift crank",
      "Raise the rewind knob to clear the chamber.",
    ],
    insert: [
      "insert",
      "Insert cartridge",
      "Seat the film in the left chamber.",
    ],
    lower: ["crank", "Lower crank", "Seat the knob over the cartridge."],
    hook: ["hook", "Thread leader", "Feed the film tip into the right spool."],
    align: [
      "align",
      "Check perforations",
      "Check that the film sits flat on the guides.",
    ],
    close: ["door", "Close back", "Close the back before winding."],
    advanceFirst: [
      "wheel",
      "Advance film",
      "Slide right to wind the leader. Simulated preparation.",
    ],
    pressFirst: [
      "press",
      "Press shutter",
      "Release once without taking a picture.",
    ],
    advanceSecond: [
      "wheel",
      "Wind to 1",
      "Slide right to reach frame 1 on the simulated counter.",
    ],
  };
export function instruction({ session: s, status }: Roll): Step | undefined {
  const lastOpening = s.openings?.at(-1);
  if (s.doorOpen && lastOpening && lastOpening.durationMs === undefined)
    return {
      part: "door",
      label: "Close back",
      hint: "Film exposed. A possible light leak was recorded.",
      action: { type: "closeBack" },
    };
  if (status === "loading") {
    const part = m1Preparation[s.loadingStep]!;
    const [target, label, hint] = loading[part];
    return { part: target, label, hint, action: { type: "prepare", part } };
  }
  if (status === "early_finish" || status === "full")
    return {
      part: "release",
      label: "Press rewind release",
      hint: "Press the recessed button under the body.",
      action: { type: "rewind" },
    };
  if (status === "rewinding") {
    if (s.rewindProgress < 1)
      return {
        part: "turn",
        label: "Turn crank",
        hint:
          "Trace clockwise or tap to rewind. Simulated travel · " +
          Math.round(100 * s.rewindProgress) +
          "%",
        action: {
          type: "rewindProgress",
          progress: Math.min(1, s.rewindProgress + 0.25),
        },
      };
    if (!s.crankRaised)
      return {
        part: "crank",
        label: "Lift crank",
        hint: "Lift the knob to free the rewound film.",
        action: { type: "liftCrank" },
      };
    if (!s.doorOpen)
      return {
        part: "latch",
        label: "Open back",
        hint: "Film is safely rewound.",
        action: { type: "unloadDoor" },
      };
    return {
      part: "insert",
      label: "Remove cartridge",
      hint: "Take the roll to the lab.",
      action: { type: "removed" },
    };
  }
}
