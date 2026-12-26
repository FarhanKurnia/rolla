import { useRef, useState } from "react";
import { Link } from "react-router";
import { Body, type View } from "./Body";

const points: Record<View, [string, number, number, string][]> = {
  Closed: [
    [
      "Sliding cover",
      54,
      52,
      "The curved barrier covers the lens and flash. Swipe left to reveal them.",
    ],
  ],
  Front: [
    ["Flash panel", 45, 16, "The flash sits above the dark front panel."],
    [
      "Lens",
      66,
      54,
      "Fixed 35 mm f/2.8 lens on the reference camera. Phone optics are unchanged.",
    ],
    [
      "Barrier",
      24,
      49,
      "The barrier rests on the left when open. Swipe right to close.",
    ],
  ],
  Rear: [
    [
      "Back release",
      7,
      49,
      "The release is on the left edge, viewed from behind.",
    ],
    ["Eyepiece", 39, 21, "The finder sits above the screen."],
    [
      "LCD",
      26,
      53,
      "Sample display only. A blinking E after loading indicates a film loading error.",
    ],
    [
      "Mode controls",
      44,
      70,
      "Flash and timer controls sit below the screen. The recessed rewind button is to their right.",
    ],
    [
      "Film window",
      70,
      54,
      "The vertical window is on the cartridge side. This model omits the date controls.",
    ],
  ],
  Top: [
    [
      "Shutter",
      82,
      53,
      "An oval release sits near the thicker end of the body.",
    ],
  ],
  Base: [
    [
      "Tripod socket",
      13,
      38,
      "The socket sits near the battery cover. The underside is approximate.",
    ],
  ],
  Inside: [
    ["Take-up side", 8, 53, "The film leader travels toward the left."],
    [
      "Cartridge chamber",
      38,
      52,
      "The cartridge sits on the right when viewed from behind.",
    ],
    [
      "Pressure panel",
      78,
      52,
      "The hinged back extends to the right. Its inner surface is schematic.",
    ],
  ],
};
export function Review() {
  const [view, change] = useState<View>("Closed");
  const [marked, mark] = useState(false);
  const [selected, select] = useState(0);
  const start = useRef<{ id: number; x: number; y: number } | null>(null);
  const parts = points[view],
    part = parts[selected]!;
  const sliding = view === "Closed" || view === "Front";
  function show(v: View) {
    select(0);
    change(v);
  }
  return (
    <main className="mx-auto min-h-svh max-w-2xl px-4 pt-[max(12px,env(safe-area-inset-top))] pb-8">
      <header className="flex items-center justify-between">
        <Link className="font-bold leading-[44px]" to="/">
          ← Rolla
        </Link>
        <button
          className="min-h-11 px-2 text-sm text-amber-film"
          onClick={() => mark(!marked)}
        >
          {marked ? "Hide" : "Show"} markers
        </button>
      </header>
      <div className="my-5">
        <p className="font-mono text-xs uppercase tracking-widest text-amber-film">
          Body study &nbsp; / &nbsp; {view}
        </p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">
          Olympus mju-II
        </h1>
        <p className="mt-1 text-sm text-stone-400">Champagne · 35 mm f/2.8</p>
      </div>
      <div className="grid min-h-[34svh] place-items-center overflow-hidden rounded-2xl bg-radial from-stone-500 to-stone-800 py-6">
        <div
          className="relative w-[97%] select-none drop-shadow-xl"
          style={{ touchAction: sliding ? "pan-y" : "auto" }}
          onPointerDown={(e) => {
            if (
              !sliding ||
              !e.isPrimary ||
              (e.target instanceof Element && e.target.closest("button"))
            )
              return;
            e.currentTarget.setPointerCapture(e.pointerId);
            start.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
          }}
          onPointerCancel={() => {
            start.current = null;
          }}
          onPointerUp={(e) => {
            const p = start.current;
            start.current = null;
            if (!p || p.id !== e.pointerId) return;
            const dx = e.clientX - p.x;
            if (Math.abs(dx) < 36 || Math.abs(dx) < Math.abs(e.clientY - p.y))
              return;
            show(dx < 0 ? "Front" : "Closed");
          }}
        >
          <Body view={view} />
          {marked &&
            parts.map(([name, x, y], i) => (
              <button
                className="absolute grid size-11 -translate-1/2 place-items-center"
                style={{ left: x + "%", top: y + "%" }}
                aria-label={name}
                aria-pressed={i === selected}
                key={name}
                onClick={() => select(i)}
              >
                <span
                  className={
                    "grid size-7 place-items-center rounded-full font-bold text-black shadow-md " +
                    (i === selected ? "bg-amber-film" : "bg-white")
                  }
                >
                  {i + 1}
                </span>
              </button>
            ))}
        </div>
      </div>
      <div
        className="mt-4 grid grid-cols-3 gap-2"
        role="group"
        aria-label="View"
      >
        {(Object.keys(points) as View[]).map((v) => (
          <button
            key={v}
            className="min-h-11 rounded-lg border border-stone-700 text-sm aria-pressed:border-amber-film aria-pressed:text-amber-film"
            aria-pressed={view === v}
            onClick={() => show(v)}
          >
            {v}
          </button>
        ))}
      </div>
      <section className="mt-5 min-h-26" aria-live="polite">
        <h2 className="text-lg font-bold">
          {marked ? part[0] : sliding ? "Sliding cover" : view + " view"}
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-stone-300">
          {marked
            ? part[3]
            : sliding
              ? view === "Closed"
                ? "Swipe left across the camera or tap Front to open."
                : "Swipe right across the camera or tap Closed to shut."
              : "Show markers to inspect this view."}
        </p>
      </section>
      <footer className="border-t border-stone-700 pt-3 text-xs text-stone-400">
        Visual review only · Camera and film controls are inactive.
      </footer>
    </main>
  );
}
