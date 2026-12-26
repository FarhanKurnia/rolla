import { capture, stillCamera } from "./camera";
import type { Source } from "../persistence/database";

export function framing(width: number, height: number, portrait: boolean) {
  const ratio = portrait ? 2 / 3 : 3 / 2;
  const w = Math.min(width, Math.round(height * ratio));
  const h = Math.min(height, Math.round(width / ratio));
  return {
    x: Math.floor((width - w) / 2),
    y: Math.floor((height - h) / 2),
    width: w,
    height: h,
  };
}

async function constrain(
  track: MediaStreamTrack,
  key: string,
  value: string | boolean,
) {
  try {
    await track.applyConstraints({ advanced: [{ [key]: value }] });
    return Reflect.get(track.getSettings(), key) === value;
  } catch {
    return false;
  }
}

export async function configure(
  track: MediaStreamTrack,
  focusPolicy: "hold" | "device" | "auto" = "hold",
) {
  const camera = stillCamera(track);
  const caps = track.getCapabilities?.() ?? {};
  const modes = Reflect.get(caps, "focusMode") ?? [];
  const distance = Reflect.get(track.getSettings(), "focusDistance");
  let locked = false;
  if (
    focusPolicy === "hold" &&
    modes.includes("manual") &&
    typeof distance === "number" &&
    Number.isFinite(distance)
  ) {
    try {
      await track.applyConstraints({
        advanced: [
          {
            focusMode: "manual",
            focusDistance: distance,
          } as MediaTrackConstraintSet,
        ],
      });
      const actual = track.getSettings();
      locked =
        Reflect.get(actual, "focusMode") === "manual" &&
        Reflect.get(actual, "focusDistance") === distance;
    } catch {
      /* Continue with the device focus mode. */
    }
  }
  if (focusPolicy !== "device" && !locked && modes.includes("continuous"))
    await constrain(track, "focusMode", "continuous");
  const focus = locked
    ? "Focus locked"
    : Reflect.get(track.getSettings(), "focusMode") === "continuous"
      ? "Device autofocus"
      : "Device focus";
  let lightModes: FillLightMode[] = [];
  try {
    lightModes = (await camera?.getPhotoCapabilities())?.fillLightMode ?? [];
  } catch {
    /* Optional API */
  }
  const flash = lightModes.includes("flash") && lightModes.includes("off");
  const light = flash
    ? "Flash"
    : Reflect.get(caps, "torch") === true
      ? "Continuous torch"
      : "Unavailable";
  return {
    track,
    camera,
    focus,
    light,
    lightModes,
    off: lightModes.includes("off"),
  };
}
export type Device = Awaited<ReturnType<typeof configure>>;

export async function toggleLight(device: Device, on: boolean) {
  if (device.light === "Flash") return;
  if (
    device.light !== "Continuous torch" ||
    !(await constrain(device.track, "torch", on))
  )
    throw Error("Lighting unavailable");
}

export interface OlympusShot {
  dxISO: number;
  spot: boolean;
  spotGain: number;
  timer: boolean;
  flash?: FillLightMode | undefined;
}
export async function original(
  video: HTMLVideoElement,
  device: Device,
  lit: boolean,
  weather?: import("../domain/roll").Weather,
  olympus?: OlympusShot,
): Promise<Source> {
  if (device.track.readyState !== "live" || video.readyState < 2)
    throw Error("Inactive camera");
  if (weather && lit) throw Error("M1 does not support a light");
  const capturedAt = Date.now();
  const settings = device.track.getSettings();
  const portrait = video.videoHeight > video.videoWidth;
  const mode =
    olympus?.flash ??
    (lit && device.light === "Flash"
      ? "flash"
      : device.off
        ? "off"
        : undefined);
  if (olympus?.flash && !device.lightModes.includes(olympus.flash))
    throw Error("Flash mode unavailable");
  const { blob, width, height, method } = await capture(
    video,
    device.camera,
    mode,
  );
  const facts: Source["device"] = {
    method,
    lightingRequest: lit
      ? device.light
      : (olympus?.flash ?? (olympus ? "Not requested" : "Off")),
  };
  for (const key of [
    "iso",
    "exposureTime",
    "exposureCompensation",
    "focusMode",
    "facingMode",
    "torch",
    "width",
    "height",
  ]) {
    const value = Reflect.get(settings, key);
    if (
      typeof value === "string" ||
      typeof value === "boolean" ||
      (typeof value === "number" && Number.isFinite(value))
    )
      facts[key] = value;
  }
  return {
    blob,
    width,
    height,
    capturedAt,
    device: facts,
    orientation: portrait ? "portrait" : "landscape",
    crop: framing(width, height, portrait),
    simulation: olympus
      ? {
          camera: "olympus-mju-ii",
          dxISO: olympus.dxISO,
          spotGain: olympus.spotGain,
          metering: olympus.spot ? "Simulated spot" : "Device",
          selfTimer: olympus.timer,
          halfPress: "Simulated",
        }
      : weather
        ? {
            camera: "fujica-m1",
            weather,
            exposure: "simulated",
            focus: "device",
          }
        : {
            camera: "kodak-m35",
            exposure: "fixed",
            focus: "fixed",
            fNumber: 10,
            shutterSeconds: 1 / 120,
          },
  };
}
