import type { Device } from "../../platform/shooting";
export function flashOptions(device: Pick<Device, "lightModes"> | undefined) {
  return (["auto", "off", "flash"] as const).filter((mode) =>
    device?.lightModes.includes(mode),
  );
}
// Relative correction on the processed preview, not a physical light reading.
export function spotGain(luminance: number) {
  return Math.min(1.45, Math.max(0.65, 128 / Math.max(1, luminance)));
}
export function sampleSpot(video: HTMLVideoElement) {
  const { videoWidth: w, videoHeight: h } = video;
  if (!w || !h || video.readyState < 2) throw Error("Preview not ready");
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 12;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw Error("Meter unavailable");
  const side = Math.min(w, h) * 0.12;
  ctx.drawImage(
    video,
    (w - side) / 2,
    (h - side) / 2,
    side,
    side,
    0,
    0,
    12,
    12,
  );
  const { data } = ctx.getImageData(0, 0, 12, 12);
  let total = 0;
  for (let i = 0; i < data.length; i += 4)
    total += 0.2126 * data[i]! + 0.7152 * data[i + 1]! + 0.0722 * data[i + 2]!;
  return spotGain(total / 144);
}
