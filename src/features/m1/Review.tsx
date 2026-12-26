import { useState } from "react";
import { Link } from "react-router";
import { Front } from "./Front";

import { Rear, Top, Base } from "./Angles";
import { OpenBack } from "./OpenBack";
const angles = {
  Front: {
    Art: Front,
    parts: [
      {
        name: "Finder window",
        x: 71,
        y: 19,
        detail:
          "Two adjacent windows sit above the lens. The darker pane is on the right in front view.",
      },
      {
        name: "Lens surround",
        x: 53,
        y: 58,
        detail:
          "A raised circular surround with a narrow metallic ring. Lens settings await verification.",
      },
      {
        name: "Front texture",
        x: 21,
        y: 65,
        detail:
          "A slim vertical ridge stands out against the textured lower panel.",
      },
    ],
  },
  Rear: {
    Art: Rear,
    parts: [
      {
        name: "Eyepiece",
        x: 28,
        y: 21,
        detail:
          "The eyepiece sits in a raised rectangular surround on the left.",
      },
      {
        name: "Advance wheel",
        x: 69,
        y: 27,
        detail: "A ribbed wheel projects above the top edge of the door.",
      },
      {
        name: "Back door",
        x: 40,
        y: 64,
        detail: "The textured back covers most of the lower body.",
      },
    ],
  },
  Top: {
    Art: Top,
    parts: [
      {
        name: "Rewind crank",
        x: 16,
        y: 52,
        detail: "The folding arm rests on the circular knob.",
      },
      {
        name: "Flash shoe",
        x: 44,
        y: 60,
        detail:
          "The metal shoe is shown for reference. External flash is unavailable.",
      },
      {
        name: "Shutter",
        x: 72,
        y: 40,
        detail: "The green rectangular release is next to a dark ridged panel.",
      },
      {
        name: "Counter",
        x: 81,
        y: 65,
        detail:
          "A small window sits behind the shutter. Numbering remains unverified.",
      },
      {
        name: "Lens symbols",
        x: 47,
        y: 26,
        detail:
          "Sun, cloud and lightning symbols appear on the lens ring. Their optical settings remain unverified.",
      },
    ],
  },
  Base: {
    Art: Base,
    parts: [
      {
        name: "Recessed button",
        x: 72,
        y: 41,
        detail:
          "A round button sits inside a rectangular recess. The exact release sequence needs confirmation.",
      },
    ],
  },
  "Open back": {
    Art: OpenBack,
    parts: [
      {
        name: "Cartridge chamber",
        x: 13,
        y: 50,
        detail:
          "The left recess and upper spindle are visible with the back open.",
      },
      {
        name: "Film gate",
        x: 32,
        y: 51,
        detail: "The rectangular opening sits between the guide rails.",
      },
      {
        name: "Right spool",
        x: 55,
        y: 51,
        detail:
          "Two vertical shafts are visible on this side. Threading details are provisional.",
      },
      {
        name: "Door",
        x: 77,
        y: 46,
        detail:
          "The back swings out to the right. Its angle and inner panel are approximate.",
      },
    ],
  },
} as const;
type Angle = keyof typeof angles;

export function Review() {
  const [angle, setAngle] = useState<Angle>("Front");
  const { Art, parts } = angles[angle];
  const [current, select] = useState(0);
  const [visible, toggle] = useState(false);
  const part = parts[current]!;
  return (
    <main className="mx-auto flex min-h-svh max-w-2xl flex-col px-4 py-5">
      <header className="flex items-center justify-between">
        <Link className="leading-[44px] font-bold" to="/">
          ← Rolla
        </Link>
        <button
          className="min-h-11 px-2 text-sm text-amber-film"
          onClick={() => toggle(!visible)}
        >
          {visible ? "Hide" : "Show"} markers
        </button>
      </header>
      <div className="my-5">
        <p className="font-mono text-xs tracking-widest text-amber-film">
          BODY STUDY &nbsp; / &nbsp; {angle.toUpperCase()}
        </p>
        <h1 className="mt-2 text-4xl font-bold tracking-tight">Fujica M1</h1>
        <p className="mt-1 text-sm text-stone-400">Black · Indonesia · 35 mm</p>
      </div>
      <div className="flex flex-1 items-center rounded-xl bg-radial from-stone-400 to-stone-700 py-6">
        <div className="relative mx-auto w-[94%] drop-shadow-xl">
          <Art />
          {visible &&
            parts.map(({ name, x, y }, i) => (
              <button
                key={name}
                aria-label={name}
                aria-pressed={current === i}
                className="absolute grid size-11 -translate-1/2 place-items-center"
                style={{ left: x + "%", top: y + "%" }}
                onClick={() => select(i)}
              >
                <span
                  className={
                    "grid size-7 place-items-center rounded-full font-mono text-sm font-bold text-black shadow-lg " +
                    (current === i ? "bg-amber-film" : "bg-white")
                  }
                >
                  {i + 1}
                </span>
              </button>
            ))}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="View">
        {(Object.keys(angles) as Angle[]).map((name) => (
          <button
            key={name}
            aria-pressed={angle === name}
            className="min-h-11 grow rounded-lg border border-stone-600 px-3 text-sm aria-pressed:border-amber-film aria-pressed:text-amber-film"
            onClick={() => {
              select(0);
              setAngle(name);
            }}
          >
            {name}
          </button>
        ))}
      </div>
      <section aria-live="polite" className="my-6 min-h-28">
        <h2 className="text-lg font-bold">
          {visible
            ? part.name
            : angle === "Open back"
              ? angle
              : angle + " view"}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-stone-300">
          {visible
            ? part.detail
            : angle === "Open back"
              ? "Reference study only. The door angle and small details are approximate."
              : "Inspect the silhouette and finishes. Show markers to explore individual details."}
        </p>
      </section>
      <footer className="border-t border-stone-700 py-3 text-xs text-stone-400">
        Visual review only · Camera controls are inactive.
      </footer>
    </main>
  );
}
