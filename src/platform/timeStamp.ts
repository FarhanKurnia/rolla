import { localDate } from "./exportFiles";

export function captureStamp(time: number) {
  const value = localDate(time);
  const date = value.slice(0, 10),
    clock = value.slice(11);
  return date.split(":").reverse().join("/") + " " + clock.slice(0, 5);
}

// Seven segments in a 5 × 10 cell, starting at the top and going clockwise.
const segments = [
  [0, 0, 5, 0],
  [5, 0, 5, 5],
  [5, 5, 5, 10],
  [5, 10, 0, 10],
  [0, 10, 0, 5],
  [0, 5, 0, 0],
  [0, 5, 5, 5],
] as const;
const digits = [63, 6, 91, 79, 102, 109, 125, 7, 127, 111];

export function drawTime(
  ctx: CanvasRenderingContext2D,
  time: number,
  left: number,
  bottom: number,
  size: number,
) {
  const path = new Path2D();
  let x = 0;
  function line(a: number, b: number, c: number, d: number) {
    path.moveTo(x + a, b);
    path.lineTo(x + c, d);
  }
  for (const char of captureStamp(time)) {
    if (char === "/") {
      line(0, 10, 4, 0);
      x += 7;
    } else if (char === ":") {
      line(0, 3, 0, 4);
      line(0, 7, 0, 8);
      x += 3;
    } else if (char === " ") {
      x += 4;
    } else {
      segments.forEach(([a, b, c, d], i) => {
        if ((digits[Number(char)] ?? 0) & (1 << i)) line(a, b, c, d);
      });
      x += 7.5;
    }
  }
  ctx.save();
  ctx.translate(left, bottom - size);
  ctx.scale(size / 10, size / 10);
  ctx.lineCap = "square";
  ctx.shadowColor = "rgba(120,35,0,.8)";
  ctx.shadowBlur = size * 0.2;
  ctx.lineWidth = 1.9;
  ctx.strokeStyle = "rgba(62,19,0,.75)";
  ctx.stroke(path);
  ctx.shadowColor = "transparent";
  ctx.lineWidth = 1.12;
  ctx.strokeStyle = "#ff9a42";
  ctx.stroke(path);
  ctx.restore();
}
