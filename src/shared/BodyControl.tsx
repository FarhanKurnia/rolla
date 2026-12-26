import { useRef } from "react";
export function BodyControl({
  x,
  y,
  className,
  motion,
  label,
  perform,
  disabled,
}: {
  x: number;
  y: number;
  className: string | undefined;
  motion?: "slide" | "turn" | undefined;
  label: string;
  perform: () => void;
  disabled: boolean;
}) {
  const turn = motion === "turn";
  const drag = turn || motion === "slide";
  const gesture = useRef<{
    start: number;
    angle: number;
    total: number;
    pointer: number;
  } | null>(null);
  function angle(e: React.PointerEvent<HTMLButtonElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    return Math.atan2(
      e.clientY - rect.top - rect.height / 2,
      e.clientX - rect.left - rect.width / 2,
    );
  }
  const axis = (e: React.PointerEvent) =>
    matchMedia("(orientation: portrait)").matches ? e.clientY : e.clientX;
  return (
    <button
      type="button"
      aria-label={label + " on body"}
      disabled={disabled}
      className={className}
      style={{ left: x + "%", top: y + "%" }}
      onPointerDown={(e) => {
        if (!drag || !e.isPrimary || disabled) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        gesture.current = {
          pointer: e.pointerId,
          start: axis(e),
          angle: angle(e),
          total: 0,
        };
      }}
      onPointerMove={(e) => {
        const g = gesture.current;
        if (!g || e.pointerId !== g.pointer) return;
        const a = angle(e);
        const delta = a - g.angle;
        g.total += Math.atan2(Math.sin(delta), Math.cos(delta));
        g.angle = a;
        if (turn ? g.total >= Math.PI / 2 : axis(e) - g.start >= 22) {
          gesture.current = null;
          perform();
        }
      }}
      onLostPointerCapture={() => {
        gesture.current = null;
      }}
      onClick={(e) => {
        if (!drag || e.detail === 0) perform();
      }}
    >
      <span aria-hidden="true">{turn ? "↻" : drag ? "→" : ""}</span>
    </button>
  );
}
