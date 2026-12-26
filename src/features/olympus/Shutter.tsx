import { useEffect, useRef, useState } from "react";
import type { OlympusShot } from "../../platform/shooting";
import s from "./Camera.module.css";

export function Shutter({
  prepare,
  release,
  disabled,
  held,
  countdown,
  pressed,
  tick,
  body,
}: {
  prepare: () => OlympusShot;
  release: (shot: OlympusShot) => void;
  disabled: boolean;
  held: boolean;
  countdown: number;
  pressed: (v: boolean) => void;
  tick: (v: number) => void;
  body: boolean;
}) {
  const [error, fail] = useState(false);
  const pending = useRef<OlympusShot | null>(null);
  const interval = useRef<number | undefined>(undefined);
  function cancel() {
    pending.current = null;
    pressed(false);
    window.clearInterval(interval.current);
    interval.current = undefined;
    tick(0);
  }
  useEffect(() => {
    const hide = () => {
      if (document.hidden) cancel();
    };
    window.addEventListener("pagehide", cancel);
    document.addEventListener("visibilitychange", hide);
    return () => {
      window.removeEventListener("pagehide", cancel);
      document.removeEventListener("visibilitychange", hide);
      cancel();
    };
  }, []);
  function down() {
    if (
      disabled ||
      document.hidden ||
      pending.current ||
      interval.current !== undefined
    )
      return;
    fail(false);
    try {
      pending.current = prepare();
      pressed(true);
    } catch {
      fail(true);
    }
  }
  function up() {
    const shot = pending.current;
    pending.current = null;
    pressed(false);
    if (!shot || disabled || document.hidden) return;
    if (!shot.timer) {
      release(shot);
      return;
    }
    const end = performance.now() + 12000;
    tick(12);
    interval.current = window.setInterval(() => {
      const left = Math.ceil((end - performance.now()) / 1000);
      if (document.hidden) {
        cancel();
        return;
      }
      if (left > 0) {
        tick(left);
        return;
      }
      cancel();
      release(shot);
    }, 100);
  }
  return (
    <>
      {error && (
        <span role="alert">Meter unavailable. Retry or disable Spot.</span>
      )}
      {countdown ? (
        <button
          className={body ? s.bodyCancel : s.cancel}
          onPointerDown={cancel}
          onClick={(e) => {
            if (!e.detail) cancel();
          }}
        >
          Cancel timer · {countdown}s
        </button>
      ) : (
        <button
          className={body ? s.bodyShutter : s.shutter}
          disabled={disabled}
          aria-label={body ? "Shutter on body" : "Take photo"}
          aria-pressed={held}
          onPointerDown={(e) => {
            if (!e.isPrimary || e.button !== 0) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            down();
          }}
          onPointerCancel={cancel}
          onPointerUp={(e) => {
            if (!e.isPrimary) return;
            const box = e.currentTarget.getBoundingClientRect();
            if (
              e.clientX < box.left ||
              e.clientX > box.right ||
              e.clientY < box.top ||
              e.clientY > box.bottom
            )
              cancel();
            else up();
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") cancel();
            if (e.key === " " || e.key === "Enter") {
              e.preventDefault();
              if (!e.repeat) down();
            }
          }}
          onKeyUp={(e) => {
            if (e.key === " " || e.key === "Enter") {
              e.preventDefault();
              up();
            }
          }}
          onBlur={() => {
            if (pending.current) cancel();
          }}
          onClick={(e) => {
            if (e.detail === 0) {
              down();
              up();
            }
          }}
        >
          {body ? "" : held ? "Release to shoot" : "Take photo"}
        </button>
      )}
    </>
  );
}
