import { drawTime } from "./timeStamp";

export async function jpegCopy(
  blob: Blob,
  ...[kind, capturedAt]: ["thumbnail" | "recovery"] | ["developed", number]
) {
  const canvas = document.createElement("canvas");
  const url = URL.createObjectURL(blob);
  try {
    const photo = new Image();
    photo.src = url;
    await photo.decode();
    const ratio =
      kind === "thumbnail"
        ? Math.min(1, 384 / Math.max(photo.naturalWidth, photo.naturalHeight))
        : 1;
    const w = (canvas.width = Math.round(photo.naturalWidth * ratio));
    const h = (canvas.height = Math.round(photo.naturalHeight * ratio));
    const ctx = canvas.getContext("2d", { alpha: false, colorSpace: "srgb" });
    if (!ctx || !w || !h) throw Error("Photo could not be decoded");
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(photo, 0, 0, w, h);
    if (kind === "developed") {
      const size = Math.min(w / 23, Math.max(10, Math.min(w, h) * 0.033));
      const inset = Math.max(2, Math.round(Math.min(w, h) * 0.024));
      ctx.font = "600 " + size + "px Helvetica, Arial, sans-serif";
      ctx.textAlign = "right";
      ctx.textBaseline = "bottom";
      ctx.fillStyle = "rgba(255,255,255,.94)";
      ctx.shadowColor = "rgba(0,0,0,.85)";
      ctx.shadowBlur = size * 0.18;
      ctx.shadowOffsetY = size * 0.05;
      ctx.strokeStyle = "rgba(0,0,0,.65)";
      ctx.lineWidth = size * 0.095;
      ctx.lineJoin = "round";
      ctx.strokeText("Shot on Rolla", w - inset, h - inset);
      ctx.fillText("Shot on Rolla", w - inset, h - inset);
      drawTime(ctx, capturedAt, inset, h - inset, size);
    }
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (file) =>
          file?.size && file.type === "image/jpeg"
            ? resolve(file)
            : reject(Error("JPEG encoding failed")),
        "image/jpeg",
        kind === "thumbnail" ? 0.84 : 0.96,
      ),
    );
  } finally {
    URL.revokeObjectURL(url);
    canvas.width = canvas.height = 1;
  }
}

export function download(file: File) {
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = file.name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

export function canShare(files: File[]) {
  try {
    return (
      files.length > 0 && !!navigator.share && !!navigator.canShare?.({ files })
    );
  } catch {
    return false;
  }
}
