import { prints } from "./prints";
import { gold200 } from "./gold200";
// Profile versions describe identity and approved behavior. Film calibration is pending.
export const cameras = {
  "kodak-m35": {
    name: "Kodak M35",
    variant: "Yellow",
    version: 1,
    advance: "manual",
    focus: "fixed",
    exposure: "fixed",
  },
  "fujica-m1": {
    name: "Fujica M1",
    variant: "Black · Indonesia",
    version: 1,
    advance: "manual",
    focus: "unknown",
    exposure: "unknown",
  },
  "olympus-mju-ii": {
    name: "Olympus mju-II",
    variant: "Champagne/Silver",
    version: 1,
    advance: "automatic",
    focus: "autofocus",
    exposure: "automatic",
  },
} as const;
export const films = {
  "gold-200": {
    name: "Kodak Gold 200",
    iso: gold200.iso,
    type: "color-negative",
    version: prints["gold-200"].version,
  },
  "ultramax-400": {
    name: "Kodak Ultramax 400",
    iso: 400,
    type: "color-negative",
    version: prints["ultramax-400"].version,
  },
  "portra-400": {
    name: "Kodak Portra 400",
    iso: 400,
    type: "color-negative",
    version: prints["portra-400"].version,
  },
  c200: {
    name: "Fujicolor C200",
    iso: 200,
    type: "color-negative",
    version: prints["c200"].version,
  },
  "tri-x-400": {
    name: "Kodak Tri-X 400",
    iso: 400,
    type: "black-and-white",
    version: prints["tri-x-400"].version,
  },
  "hp5-plus-400": {
    name: "Ilford HP5 Plus 400",
    iso: 400,
    type: "black-and-white",
    version: prints["hp5-plus-400"].version,
  },
} as const;

export type CameraId = keyof typeof cameras;
export type FilmId = keyof typeof films;
export function select(camera: CameraId, film: FilmId) {
  if (!Object.hasOwn(cameras, camera) || !Object.hasOwn(films, film))
    throw new Error("Unknown profile");
  return {
    camera,
    film,
    cameraVersion: cameras[camera].version,
    filmVersion: films[film].version,
    advance: cameras[camera].advance,
  };
}
