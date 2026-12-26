import { zipSync } from "fflate";

const pad = (n: number) => String(n).padStart(2, "0");
export function localDate(time: number) {
  const d = new Date(time);
  if (!Number.isFinite(d.getTime())) throw Error("Missing date");
  return (
    d.getFullYear() +
    ":" +
    pad(d.getMonth() + 1) +
    ":" +
    pad(d.getDate()) +
    " " +
    pad(d.getHours()) +
    ":" +
    pad(d.getMinutes()) +
    ":" +
    pad(d.getSeconds())
  );
}
export function fileBase(time: number, roll: number, n: number) {
  return (
    "Rolla_" +
    localDate(time).slice(0, 10).replaceAll(":", "") +
    "_R" +
    String(roll).padStart(3, "0") +
    "_F" +
    pad(n)
  );
}

// Write a fresh EXIF segment. Only the simulation description and local timestamp
// are included. The image was oriented and encoded before this step.
export function withMetadata(jpeg: Blob, time: number, description: string) {
  const encode = new TextEncoder();
  const date = encode.encode(localDate(time) + "\0");
  const text = encode.encode(description.replace(/[^ -~]/g, "-") + "\0");
  // TIFF header, IFD0 with two entries, ExifIFD with DateTimeOriginal.
  const offset = 56;
  const bytes = new Uint8Array(10 + offset + date.length + text.length);
  if (bytes.length > 65535) throw Error("Description too long");
  bytes.set([255, 225, 0, 0, 69, 120, 105, 102, 0, 0, 73, 73, 42, 0]);
  new DataView(bytes.buffer).setUint16(2, bytes.length - 2);
  const tiff = new DataView(bytes.buffer, 10);
  const short = (at: number, n: number) => tiff.setUint16(at, n, true);
  const long = (at: number, n: number) => tiff.setUint32(at, n, true);
  long(4, 8);
  short(8, 2);
  short(10, 0x010e);
  short(12, 2);
  long(14, text.length);
  long(18, offset + date.length);
  short(22, 0x8769);
  short(24, 4);
  long(26, 1);
  long(30, 38);
  short(38, 1);
  short(40, 0x9003);
  short(42, 2);
  long(44, date.length);
  long(48, offset);
  bytes.set(date, 10 + offset);
  bytes.set(text, 10 + offset + date.length);
  return new Blob([jpeg.slice(0, 2), bytes, jpeg.slice(2)], {
    type: "image/jpeg",
  });
}

// ZIP entries use Store. JPEG payloads already contain compressed data.
export async function pack(
  files: File[],
  maxBytes: number,
  signal: AbortSignal,
) {
  const parts: File[] = [];
  let entries: Record<string, Uint8Array> = {};
  let bytes = 22;
  function flush() {
    const content = zipSync(entries, { level: 0 });
    if (content.byteLength > maxBytes) throw Error("ZIP too large");
    parts.push(
      new File(
        [new Uint8Array(content)],
        files[0]!.name.replace(/_F\d+\.jpg$/, "") +
          "_part" +
          pad(parts.length + 1) +
          ".zip",
        { type: "application/zip" },
      ),
    );
    entries = {};
    bytes = 22;
  }
  for (const file of files) {
    signal.throwIfAborted();
    const size = file.size + 76 + 2 * file.name.length;
    if (size + 22 > maxBytes)
      throw Error("Photo too large for ZIP. Export it individually.");
    if (bytes + size > maxBytes) flush();
    entries[file.name] = new Uint8Array(await file.arrayBuffer());
    bytes += size;
  }
  signal.throwIfAborted();
  if (bytes > 22) flush();
  return parts;
}
