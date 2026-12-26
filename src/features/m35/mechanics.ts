import {
  preparation,
  type Action,
  type Preparation,
  type Roll,
} from "../../domain/roll";
import type { View } from "./Body";

export const targets = {
  latch: ["Rear", 6, 55],
  lift: ["Top", 15, 43],
  cartridge: ["Open", 12, 49],
  spool: ["Open", 64, 48],
  wheel: ["Open", 65, 18],
  film: ["Open", 40, 49],
  door: ["Open", 86, 53],
  advance: ["Rear", 86, 18],
  shutter: ["Top", 72, 47],
  release: ["Base", 86, 48],
  turn: ["Top", 15, 43],
  finder: ["Rear", 52, 18],
  light: ["Front", 79, 51],
} as const satisfies Record<string, readonly [View, number, number]>;
export type Part = keyof typeof targets;
const steps: Record<Preparation, [Part, string, string]> = {
  unlatch: ["latch", "Open back", "Release the latch on the left."],
  lift: ["lift", "Lift crank", "Raise the rewind crank to clear the chamber."],
  insert: [
    "cartridge",
    "Insert cartridge",
    "Place the cartridge in the left chamber.",
  ],
  lower: ["lift", "Lower crank", "Seat the crank in the cartridge."],
  hook: [
    "spool",
    "Attach leader",
    "Hook the second perforation onto the take-up spool.",
  ],
  tension: [
    "wheel",
    "Tighten film",
    "Slide the wheel right until the film lies flat.",
  ],
  align: [
    "film",
    "Check alignment",
    "Check that the perforations line up with the teeth.",
  ],
  close: ["door", "Close back", "Close the door to protect the film."],
  advanceFirst: [
    "advance",
    "Advance film",
    "Slide the wheel right. First preparation cycle.",
  ],
  pressFirst: [
    "shutter",
    "Press shutter",
    "Preparation 1 of 2. No photo is taken.",
  ],
  advanceSecond: [
    "advance",
    "Advance film",
    "Slide the wheel right for the second cycle.",
  ],
  pressSecond: [
    "shutter",
    "Press shutter",
    "Preparation 2 of 2. The counter will start at 1.",
  ],
};
interface Instruction {
  part: Part;
  label: string;
  hint: string;
  action: Action;
}
export function instruction(roll: Roll): Instruction | undefined {
  const { session, status } = roll;
  if (
    status === "loading" &&
    !(session.doorOpen && session.loadingStep > preparation.indexOf("close"))
  ) {
    const part = preparation[session.loadingStep]!;
    const [target, label, hint] = steps[part];
    return { part: target, label, hint, action: { type: "prepare", part } };
  }
  if (session.doorOpen && session.rewindProgress !== 1)
    return {
      part: "door",
      label: "Close back",
      hint: "Film exposed. A possible light leak was recorded.",
      action: { type: "closeBack" },
    };
  if (status === "early_finish" || status === "full")
    return {
      part: "release",
      label: "Press rewind release",
      hint:
        status === "full"
          ? "Roll full. Release the film before rewinding."
          : "Roll finished early. Release the film.",
      action: { type: "rewind" },
    };
  if (status === "rewinding") {
    const p = session.rewindProgress;
    if (p < 1)
      return {
        part: "turn",
        label: "Turn clockwise",
        hint:
          "Rotate the crank clockwise or tap to rewind. " +
          Math.round(100 * p) +
          "%",
        action: { type: "rewindProgress", progress: Math.min(1, p + 0.25) },
      };
    if (!session.doorOpen)
      return {
        part: "latch",
        label: "Open back",
        hint: "Film safely rewound. Release the latch.",
        action: { type: "unloadDoor" },
      };
    if (!session.crankRaised)
      return {
        part: "lift",
        label: "Lift crank",
        hint: "Raise the crank to release the cartridge.",
        action: { type: "liftCrank" },
      };
    return {
      part: "cartridge",
      label: "Remove cartridge",
      hint: "Lift the rewound cartridge out of the chamber.",
      action: { type: "removed" },
    };
  }
}
