import { useEffect, useRef, useState } from "react";
import { printFor, label, available } from "../../application/library";
import type { Rolls } from "../../application/rolls";
import type { Roll } from "../../domain/roll";
import type { Print } from "../../persistence/database";
import { films, cameras } from "../../profiles/registry";
import s from "./Library.module.css";
export function Detail({
  service,
  roll,
  number,
  open,
  close,
  exportOne,
  remove,
}: {
  service: Rolls;
  roll: Roll;
  number: number;
  open: (n: number) => void;
  close: () => void;
  exportOne: () => void;
  remove: () => void;
}) {
  const [photo, setPhoto] = useState<{ url: string; print: Print }>();
  const [info, showInfo] = useState(false);
  const [error, setError] = useState(false);
  const [controls, toggle] = useState(true);
  const [zoom, scale] = useState(1);
  const origin = useRef<{ x: number; y: number } | null>(null);
  const frames = available(roll);
  const index = frames.indexOf(number);
  const p = photo?.print.provenance;
  function move(delta: number) {
    const target = frames[index + delta];
    if (target) open(target);
  }
  useEffect(() => {
    let live = true,
      url = "";
    printFor(service, roll, number)
      .then((print) => {
        if (!live) return;
        url = URL.createObjectURL(print.image);
        setPhoto({ url, print });
      })
      .catch(() => {
        if (live) setError(true);
      });
    return () => {
      live = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [service, roll, number]);
  return (
    <main className={s.detail}>
      <div
        className={s.stage}
        style={{ touchAction: zoom === 1 ? "pan-y pinch-zoom" : "auto" }}
        onPointerDown={(e) => {
          origin.current = e.isPrimary ? { x: e.clientX, y: e.clientY } : null;
        }}
        onPointerCancel={() => {
          origin.current = null;
        }}
        onPointerUp={(e) => {
          const start = origin.current;
          origin.current = null;
          if (!start) return;
          const dx = e.clientX - start.x,
            dy = e.clientY - start.y;
          if (
            zoom === 1 &&
            Math.abs(dx) > 45 &&
            Math.abs(dx) > Math.abs(dy) * 1.4
          )
            move(dx < 0 ? 1 : -1);
          else if (Math.hypot(dx, dy) < 8) toggle(!controls);
        }}
      >
        {error ? (
          <p role="alert">Photo unavailable. Check browser storage.</p>
        ) : photo ? (
          <img
            src={photo.url}
            alt={label(roll) + " · Frame " + number}
            draggable={false}
            style={{ width: zoom * 100 + "%", height: zoom * 100 + "%" }}
            onError={() => setError(true)}
          />
        ) : (
          <p role="status">Opening photo…</p>
        )}
      </div>
      {controls && (
        <>
          <header>
            <button onClick={close}>← Sheet</button>
            <strong>
              {label(roll)} / {String(number).padStart(2, "0")}
            </strong>
            <button disabled={!p} onClick={() => showInfo(!info)}>
              Info
            </button>
          </header>
          <footer>
            <button
              disabled={!index}
              onClick={() => move(-1)}
              aria-label="Previous photo"
            >
              ←
            </button>
            <button onClick={() => scale(zoom === 1 ? 2 : 1)}>
              {zoom === 1 ? "Zoom" : "Fit"}
            </button>
            <button disabled={!photo || error} onClick={exportOne}>
              Export
            </button>
            <button onClick={remove}>Delete</button>
            <button
              disabled={index === frames.length - 1}
              onClick={() => move(1)}
              aria-label="Next photo"
            >
              →
            </button>
          </footer>
        </>
      )}
      {info && p && (
        <section className={s.info}>
          <button onClick={() => showInfo(false)}>Close info</button>
          <h2>Photo info</h2>
          <p>
            {new Date(p.capturedAt).toLocaleString("en-GB")} · {p.width} ×{" "}
            {p.height} px
          </p>
          <h3>Simulation</h3>
          <p>
            {cameras[roll.camera].name} · v{p.cameraVersion}
            <br />
            {films[roll.film].name} · ISO {p.iso} · v{p.filmVersion}
            <br />
            {p.engine}
            {p.camera === "olympus-mju-ii" && (
              <>
                <br />
                DX ISO {p.simulation.dxISO} · {p.simulation.metering} ·{" "}
                {p.simulation.selfTimer ? "12 s" : "Timer off"}
              </>
            )}
            {p.camera === "fujica-m1" && (
              <>
                <br />
                Weather · {p.simulation.weather} (simulated)
              </>
            )}
          </p>
          <h3>Device</h3>
          <p>
            {p.device.method ?? "Capture method unknown"}
            <br />
            Sensor ISO {p.device.iso ?? "not reported"}
            <br />
            Focus {p.device.focusMode ?? "not reported"}
          </p>
        </section>
      )}
    </main>
  );
}
