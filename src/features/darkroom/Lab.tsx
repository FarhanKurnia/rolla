import { useEffect, useMemo, useRef, useState } from "react";
import {
  Development,
  remaining,
  supported,
} from "../../application/development";
import type { Rolls } from "../../application/rolls";
import { completed, type Roll } from "../../domain/roll";
import { films, cameras } from "../../profiles/registry";
import s from "./Lab.module.css";

type Props = {
  service: Rolls;
  roll: Roll;
  update: (r: Roll) => void;
  archive: () => void;
};

function Handover({
  start,
  busy,
  count,
  film,
}: {
  film: Roll["film"];
  count: number;
  start: () => void;
  busy: boolean;
}) {
  const slot = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; id: number } | null>(null);
  const [over, setOver] = useState(false);
  function inside(x: number, y: number) {
    const box = slot.current!.getBoundingClientRect();
    return x >= box.left && x <= box.right && y >= box.top && y <= box.bottom;
  }
  function reset(el: HTMLElement) {
    el.style.transform = "";
    drag.current = null;
    setOver(false);
  }
  return (
    <>
      <h1>Film removed</h1>
      <p>
        Drag the cartridge into the lab, or tap below. Allow at least {count}{" "}
        {count === 1 ? "second" : "seconds"} for {count}{" "}
        {count === 1 ? "photo" : "photos"}.
      </p>
      <div className={s.drop} ref={slot} data-over={over}>
        <span>↓</span>
        {over ? "Release to develop" : "Film intake"}
      </div>
      <div
        className={s.cartridge}
        data-film={film}
        data-kind={films[film].type}
        aria-hidden="true"
        onPointerDown={(e) => {
          if (busy || !e.isPrimary) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (d?.id !== e.pointerId) return;
          e.currentTarget.style.transform = `translate(${e.clientX - d.x}px,${e.clientY - d.y}px) rotate(-9deg)`;
          setOver(inside(e.clientX, e.clientY));
        }}
        onPointerUp={(e) => {
          if (drag.current?.id !== e.pointerId) return;
          reset(e.currentTarget);
          if (inside(e.clientX, e.clientY)) start();
        }}
        onLostPointerCapture={(e) => reset(e.currentTarget)}
      >
        <div>
          <b>{films[film].name.replace(/^(Kodak|Fujicolor|Ilford) /, "")}</b>
          <small>35 mm · 36</small>
        </div>
      </div>
      <button className={s.primary} disabled={busy} onClick={start}>
        Develop roll
      </button>
    </>
  );
}

function StorageHelp() {
  const [estimate, setEstimate] = useState("");
  async function check() {
    try {
      const { quota, usage } = await navigator.storage.estimate();
      if (quota === undefined || usage === undefined) throw Error();
      setEstimate(
        "Estimated browser space remaining: " +
          Math.max(0, Math.floor((quota - usage) / 1048576)) +
          " MiB. Actual space may vary.",
      );
    } catch {
      setEstimate("Storage estimate unavailable. Check your device settings.");
    }
  }
  return (
    <section>
      <button onClick={() => void check()}>Check browser storage</button>
      {estimate && (
        <p role="status">
          {estimate} Free space outside Rolla. Clearing site data deletes local
          rolls.
        </p>
      )}
    </section>
  );
}

export function Lab({ service, roll, update, archive }: Props) {
  const lab = useMemo(() => new Development(service), [service]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [verified, progress] = useState(0);
  const [wait, setWait] = useState(() => remaining(roll));
  const [confirm, setConfirm] = useState(false);
  const lock = useRef(false);
  const done = completed(roll);
  const failed = roll.job?.failed ?? [];
  const success = roll.saved - failed.length;
  const label = "Roll " + String(roll.number).padStart(3, "0");
  const available = supported(roll);

  useEffect(() => {
    if (
      !roll.job ||
      done ||
      !available ||
      (roll.status === "development_failed" && !roll.job.retries)
    )
      return;
    const timer = setInterval(() => {
      const left = remaining(roll);
      setWait(left);
      if (!left) clearInterval(timer);
    }, 500);
    return () => clearInterval(timer);
  }, [roll, done, available]);

  useEffect(() => {
    if (roll.status !== "developing" || !available) return;
    const controller = new AbortController();
    const { signal } = controller;
    async function run() {
      const result = await lab.run(roll, signal, (n) => {
        if (!signal.aborted) progress(n);
      });
      if (signal.aborted) return;
      if (result.status === "development_failed") {
        update(result);
        return;
      }
      while (remaining(roll) > 0 && !signal.aborted)
        await new Promise((done) =>
          setTimeout(done, Math.min(remaining(roll), 1000)),
        );
      if (signal.aborted) return;
      const finished = await lab.command(roll, "complete");
      if (!signal.aborted) update(finished);
    }
    run().catch(() => {
      if (!signal.aborted)
        setError(
          "Development paused. Check free space or close other Rolla tabs. Keep this site’s data.",
        );
    });
    return () => controller.abort();
  }, [roll, lab, available, update]);

  async function command(
    action: "develop" | "retry" | "reveal" | "acceptPartial",
  ) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      if (
        action === "reveal" &&
        !matchMedia("(prefers-reduced-motion: reduce)").matches
      )
        await new Promise((resolve) => setTimeout(resolve, 380));
      const result = await lab.command(roll, action);
      setConfirm(false);
      setWait(remaining(result));
      update(result);
    } catch {
      setError(
        "Couldn’t save this step. Check free space and reload to resume.",
      );
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return (
    <main className={s.lab}>
      <header>
        <strong>
          Rolla<span>.</span>
        </strong>
        <span>PHOTO LAB</span>
      </header>
      <div className={s.ticket}>
        <strong>{label}</strong>
        <span>
          {new Date(roll.createdAt).toLocaleDateString("en-GB", {
            day: "numeric",
            month: "short",
            year: "numeric",
          })}
        </span>
        <span>
          {cameras[roll.camera].name} · {films[roll.film].name}
        </span>
        <span>
          {roll.saved} {roll.saved === 1 ? "frame" : "frames"}
        </span>
      </div>
      {!available ? (
        <>
          <h1>Film stored</h1>
          <p>
            This profile isn’t ready for development. Keep this browser’s site
            data. The original roll is locked and unchanged.
          </p>
        </>
      ) : roll.status === "closed" ? (
        <Handover
          film={roll.film}
          count={roll.saved}
          busy={busy}
          start={() => void command("develop")}
        />
      ) : roll.status === "developing" ? (
        <>
          <h1>
            {error
              ? "Paused"
              : verified === roll.saved
                ? "Finishing…"
                : "Developing…"}
          </h1>
          <p>
            Keep this tab open for processing. Your progress resumes if you
            leave.
          </p>
          <div
            className={s.tray}
            data-kind={films[roll.film].type}
            data-paused={!!error}
            aria-hidden="true"
          >
            <div />
            <div />
            <div />
          </div>
          <div className={s.meter} role="status">
            <span>
              {verified} / {roll.saved} verified
            </span>
            <span>
              {wait > 0
                ? Math.ceil(wait / 1000) + "s minimum left"
                : "Finishing batch"}
            </span>
          </div>
          <progress
            aria-label="Verified frames"
            value={verified}
            max={roll.saved}
          />
        </>
      ) : roll.status === "development_failed" ? (
        <>
          <h1>Needs attention</h1>
          <p>
            {success} of {roll.saved} verified. Failed frames:{" "}
            {failed.join(", ")}.
          </p>
          <p>
            Check device storage. Free space outside Rolla without clearing this
            site’s data. Originals are retained.
          </p>
          <button
            className={s.primary}
            disabled={busy}
            onClick={() => void command("retry")}
          >
            Retry failed frames
          </button>
          {!!roll.job?.retries && (
            <p>
              To recover a failed frame, open Archive &amp; settings, then
              Settings.
            </p>
          )}
          {success > 0 &&
            !!roll.job?.retries &&
            (confirm ? (
              <section>
                <p>
                  Finish with {success} {success === 1 ? "photo" : "photos"}?
                  Missing frames will stay unavailable on the contact sheet. You
                  cannot retry after finishing.
                </p>
                <button disabled={busy} onClick={() => setConfirm(false)}>
                  Cancel
                </button>
                <button
                  disabled={busy}
                  onClick={() => void command("acceptPartial")}
                >
                  Confirm partial roll
                </button>
              </section>
            ) : (
              <button
                disabled={busy || wait > 0}
                onClick={() => setConfirm(true)}
              >
                Finish with {success} {success === 1 ? "photo" : "photos"}
                {wait > 0 ? " in " + Math.ceil(wait / 1000) + "s" : ""}
              </button>
            ))}
        </>
      ) : done && roll.revealedAt === undefined ? (
        <>
          <h1>Ready for pickup</h1>
          <p>Open the envelope to see your contact sheet.</p>
          <button
            className={s.envelope}
            aria-label="Break the seal"
            disabled={busy}
            onClick={() => void command("reveal")}
          >
            <span>
              {label} · {success} {success === 1 ? "print" : "prints"}
            </span>
            <b>Rolla.</b>
          </button>
          <button
            className={s.primary}
            disabled={busy}
            onClick={() => void command("reveal")}
          >
            Open envelope
          </button>
        </>
      ) : (
        <p role="status">Opening contact sheet…</p>
      )}
      {(error || roll.status === "development_failed") && <StorageHelp />}
      {roll.status !== "developing" && !done && (
        <button onClick={archive}>Archive &amp; settings</button>
      )}
      {error && (
        <p role="alert">
          {error} <a href="/">Reload and resume</a>
        </p>
      )}
    </main>
  );
}
