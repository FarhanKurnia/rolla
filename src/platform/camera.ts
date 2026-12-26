export function describeError(error: unknown) {
  const name =
    typeof error === "object" && error && "name" in error ? error.name : "";
  switch (name) {
    case "NotAllowedError":
    case "SecurityError":
      return "Camera access blocked. Allow camera access in site settings and retry.";
    case "NotFoundError":
    case "OverconstrainedError":
      return "No usable camera. Check the connected cameras and retry.";
    case "NotReadableError":
    case "AbortError":
      return "Camera interrupted. Close other camera apps and retry.";
    default:
      return "Camera unavailable. Check browser support and retry.";
  }
}

export async function openCamera() {
  const preferred = { width: { ideal: 3840 }, height: { ideal: 2160 } };
  const devices = navigator.mediaDevices;
  const stream = await devices.getUserMedia({
    audio: false,
    video: { ...preferred, facingMode: { ideal: "environment" } },
  });
  // Only switch when a single rear 1x source is explicitly identified.
  try {
    const cameras = (await devices.enumerateDevices()).filter(
      (d) =>
        d.kind === "videoinput" &&
        /back|rear/i.test(d.label) &&
        /\b1(?:\.0)?\s*[x×](?!\w)/i.test(d.label),
    );
    const id = cameras.length === 1 ? cameras[0]?.deviceId : undefined;
    if (id && id !== stream.getVideoTracks()[0]?.getSettings().deviceId) {
      const main = await devices.getUserMedia({
        audio: false,
        video: { ...preferred, deviceId: { exact: id } },
      });
      release(stream);
      return main;
    }
  } catch {
    /* Enumeration or concurrent access may be restricted. Keep the first stream. */
  }
  return stream;
}

export function release(stream: MediaStream | null) {
  stream?.getTracks().forEach((track) => track.stop());
}

export function stillCamera(track: MediaStreamTrack) {
  try {
    const camera = new ImageCapture(track);
    if (typeof camera.takePhoto === "function") return camera;
  } catch {
    /* Canvas is available without the still-photo API. */
  }
}

export type Report = Record<string, string>;
export function inspect(track: MediaStreamTrack): Report {
  const settings = track.getSettings();
  const caps = track.getCapabilities?.() ?? {};
  const report: Report = {
    Facing: settings.facingMode ?? "Not reported",
    "Focus setting": String(
      Reflect.get(settings, "focusMode") ?? "Not reported",
    ),
    "Exposure setting": String(
      Reflect.get(settings, "exposureMode") ?? "Not reported",
    ),
    Stream:
      settings.width && settings.height
        ? settings.width + " × " + settings.height
        : "Not reported",
    "Frame rate": settings.frameRate?.toFixed(1) ?? "Not reported",
  };
  for (const key of [
    "focusMode",
    "focusDistance",
    "exposureMode",
    "exposureCompensation",
    "exposureTime",
    "iso",
    "torch",
    "zoom",
  ]) {
    report[key] = JSON.stringify(Reflect.get(caps, key)) ?? "Not reported";
  }
  return report;
}

export async function imageSize(blob: Blob) {
  const url = URL.createObjectURL(blob);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    return { width: image.naturalWidth, height: image.naturalHeight };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function videoFrame(video: HTMLVideoElement) {
  const canvas = document.createElement("canvas");
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  const context = canvas.getContext("2d");
  if (!context || !canvas.width || !canvas.height)
    throw new Error("Preview not ready");
  context.drawImage(video, 0, 0);
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Encoding failed"))),
      "image/jpeg",
      0.95,
    ),
  );
}

export async function capture(
  video: HTMLVideoElement,
  camera?: ImageCapture,
  fillLightMode?: FillLightMode,
) {
  if (camera) {
    try {
      const blob = await camera.takePhoto(
        fillLightMode ? { fillLightMode } : undefined,
      );
      return { blob, method: "Image Capture", ...(await imageSize(blob)) };
    } catch (error) {
      if (fillLightMode === "flash") throw error;
      /* Unsupported or undecodable still. Disclose the fallback in the result. */
    }
  }
  const blob = await videoFrame(video);
  return { blob, method: "Video frame", ...(await imageSize(blob)) };
}
