import type { PrintLeak } from "./printLeak";
import { films } from "../profiles/registry";
import type { Roll, Opening } from "../domain/roll";
import type { Frame } from "../persistence/database";
import { developmentRecipe } from "../profiles/recipes";

export interface Input {
  roll: Pick<
    Roll,
    | "id"
    | "camera"
    | "film"
    | "filmVersion"
    | "cameraVersion"
    | "session"
    | "saved"
  >;
  frame: Frame;
  source: Blob;
  printLeak?: PrintLeak | undefined;
}
export function seedFor(s: string) {
  let n = 2166136261;
  for (let i = 0; i < s.length; i++)
    n = Math.imul(n ^ s.charCodeAt(i), 16777619);
  return n >>> 0;
}
export function leak(event: Opening, n: number) {
  const { position, rewindProgress, transport, durationMs } = event;
  if (
    event.version !== 1 ||
    !event.seed ||
    !event.id ||
    durationMs === undefined ||
    !Number.isFinite(durationMs) ||
    durationMs < 0 ||
    !Number.isInteger(position) ||
    position < 0 ||
    position > 36 ||
    !(rewindProgress >= 0 && rewindProgress <= 1)
  )
    throw Error("Invalid opening");
  if (rewindProgress === 1 || transport === "removed") return;
  const center =
    transport === "rewinding"
      ? Math.max(1, Math.round(position * (1 - rewindProgress)))
      : Math.max(1, position + (transport === "ready" ? 1 : 0));
  const distance = Math.abs(center - n);
  if (distance > 1) return;
  const seed = seedFor(event.seed);
  return {
    id: event.id,
    seed,
    center,
    left: (seed & 1) === 0,
    spread: 0.13 + (0.16 * ((seed >>> 8) & 255)) / 255,
    amount:
      (distance === 0 ? 1 : 0.32) *
      (0.22 + 0.6 * (1 - Math.exp(-durationMs / 3200))),
  };
}

export function size(
  width: number,
  height: number,
  portrait: boolean,
  limit: number,
) {
  const w = portrait ? 2 : 3,
    h = portrait ? 3 : 2;
  const unit = Math.floor(
    Math.min(width / w, height / h, Math.sqrt(limit / 6)),
  );
  if (!(unit >= 1)) throw Error("Source too small");
  return { width: w * unit, height: h * unit };
}

export function plan(
  { roll, frame, source, printLeak }: Input,
  limit = 12000000,
) {
  const stock = developmentRecipe(roll);
  if (roll.camera === "olympus-mju-ii") {
    const { camera, spotGain, dxISO } = frame.simulation;
    if (
      camera !== roll.camera ||
      dxISO !== films[roll.film].iso ||
      typeof spotGain !== "number" ||
      !Number.isFinite(spotGain) ||
      spotGain < 0.65 ||
      spotGain > 1.45
    )
      throw Error("Invalid Olympus settings");
  }
  if (
    roll.camera === "fujica-m1" &&
    (frame.simulation.camera !== roll.camera ||
      !["cloud", "sun"].includes(String(frame.simulation.weather)))
  )
    throw Error("Missing M1 weather setting");
  if (
    frame.rollId !== roll.id ||
    !frame.operation ||
    !Number.isInteger(frame.number) ||
    frame.number < 1 ||
    !Number.isInteger(roll.saved) ||
    frame.number > roll.saved ||
    roll.saved > 36 ||
    frame.status !== "captured" ||
    !source.size ||
    !source.type.startsWith("image/")
  )
    throw Error("Invalid original");
  const { crop, orientation } = frame;
  const portrait = orientation === "portrait";
  if (
    (!portrait && orientation !== "landscape") ||
    ![frame.width, frame.height, crop.x, crop.y, crop.width, crop.height].every(
      (v) => Number.isSafeInteger(v) && v >= 0,
    ) ||
    crop.x + crop.width > frame.width ||
    crop.y + crop.height > frame.height ||
    Math.abs(
      crop.width * (portrait ? 3 : 2) - crop.height * (portrait ? 2 : 3),
    ) > 2
  )
    throw Error("Invalid crop");
  const effects = (roll.session.openings ?? []).flatMap(
    (e) => leak(e, frame.number) ?? [],
  );
  if (
    printLeak &&
    (printLeak.version !== 1 ||
      printLeak.frame !== frame.number ||
      effects.length)
  )
    throw Error("Invalid print light");
  const { width, height } = size(
    crop.width,
    crop.height,
    portrait,
    Math.min(limit, 12000000),
  );
  return {
    width,
    height,
    seed: seedFor(frame.operation),
    effects,
    ...(printLeak ? { printLeak } : {}),
    orientation,
    crop,
    frame: frame.operation,
    engine: stock.engine,
    film: roll.film,
    filmVersion: stock.version,
    camera: roll.camera,
    cameraVersion: roll.cameraVersion,
    iso: films[roll.film].iso,
    device: frame.device,
    simulation: frame.simulation,
    capturedAt: frame.capturedAt,
    original: frame.original,
    colorSpace: "srgb" as const,
  };
}
export type Plan = ReturnType<typeof plan>;
