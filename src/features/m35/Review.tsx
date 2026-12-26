import { useState } from "react";
import { Link } from "react-router";
import { Body, views, type View } from "./Body";
import s from "./Review.module.css";

const details: Record<View, readonly [string, number, number, string][]> = {
  Front: [
    ["Lens", 42, 55, "Fixed lens surround and molded grip."],
    [
      "Flash switch",
      79,
      51,
      "The slider travels to the right to enable flash.",
    ],
    ["Flash", 80, 14, "Ribbed diffuser above the switch."],
  ],
  Rear: [
    ["Finder", 52, 18, "Rear eyepiece above the film door."],
    ["Advance wheel", 86, 18, "Manual film advance at the upper right."],
    ["Door", 7, 54, "The back opens from the left. Side latch detail pending."],
  ],
  Top: [
    ["Rewind crank", 15, 43, "Folded handle. Clockwise rotation for rewind."],
    ["Shutter", 72, 47, "The small counter above the shutter is read-only."],
  ],
  Base: [
    ["Rewind release", 86, 48, "Press before turning the rewind crank."],
    ["Battery door", 53, 43, "Shown for reference only."],
  ],
  Open: [
    ["Chamber", 12, 48, "The cartridge sits on the left."],
    ["Take-up spool", 64, 49, "The film leader travels across to the right."],
    [
      "Back door",
      87,
      54,
      "Partial opening shown. Interior details are provisional.",
    ],
  ],
};
export function Review() {
  const [view, setView] = useState<View>("Front");
  const [index, setIndex] = useState(0);
  const [visible, setVisible] = useState(true);
  const parts = details[view];
  const current = parts[index]!;
  return (
    <main className={s.page}>
      <header>
        <Link to="/">← Rolla</Link>
        <button style={{ minHeight: 44 }} onClick={() => setVisible(!visible)}>
          {visible ? "Hide markers" : "Show markers"}
        </button>
      </header>
      <h1>Kodak M35</h1>
      <p className={s.sub}>Yellow · 35 mm</p>
      <div className={s.stage}>
        <div className={s.body}>
          <Body view={view} />
          {visible &&
            parts.map(([name, x, y], i) => (
              <button
                className={s.pin}
                key={name}
                aria-label={name}
                aria-pressed={index === i}
                style={{ left: x + "%", top: y + "%" }}
                onClick={() => setIndex(i)}
              >
                <span>{i + 1}</span>
              </button>
            ))}
        </div>
      </div>
      <div className={s.views} role="group" aria-label="Camera angle">
        {views.map((v) => (
          <button
            key={v}
            aria-pressed={v === view}
            onClick={() => {
              setIndex(0);
              setView(v);
            }}
          >
            {v}
          </button>
        ))}
      </div>
      <section aria-live="polite">
        <h2>
          <span>0{index + 1}</span> {current[0]}
        </h2>
        <p>{current[3]}</p>
      </section>
      <footer>
        {visible
          ? "Tap a number to inspect a part."
          : "Show markers to inspect parts."}{" "}
        Illustration only. No camera or film is activated.
      </footer>
    </main>
  );
}
