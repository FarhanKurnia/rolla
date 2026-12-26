import { gold200, legacyGold } from "./gold200";
import { prints } from "./prints";
import type { FilmId } from "./registry";

// Artistic response controls for processed sRGB inputs. Curve knots are evenly
// spaced. Color profiles mix channel deviations from gray. Monochrome profiles
// weight source channels before applying the tone curve.
const base = {
  engine: "rolla-3",
  version: 1,
  jpegQuality: 0.96,
  thumbnailQuality: 0.9,
} as const;
const previous = {
  "gold-200": gold200,
  "ultramax-400": {
    ...base,
    curve: [4, 23, 55, 94, 136, 176, 212, 239, 252],
    saturation: 1.08,
    warmth: [3, 1, -2],
    mix: [1.04, 0.99, 1.14],
    green: 0.08,
    grain: 10,
    fine: 0.58,
    medium: 0.7,
    coarse: 0.5,
  },
  "portra-400": {
    ...base,
    curve: [11, 38, 71, 105, 138, 169, 197, 223, 245],
    saturation: 0.94,
    warmth: [5, 1, -3],
    mix: [1, 0.96, 0.96],
    green: -0.05,
    grain: 7.3,
    fine: 0.72,
    medium: 0.58,
    coarse: 0.36,
  },
  c200: {
    ...base,
    curve: [6, 28, 60, 95, 130, 164, 198, 229, 249],
    saturation: 1,
    warmth: [-3, 3, 2],
    mix: [0.97, 1.04, 1.02],
    green: 0.16,
    grain: 8.5,
    fine: 0.62,
    medium: 0.68,
    coarse: 0.42,
  },
  "tri-x-400": {
    ...base,
    curve: [3, 16, 43, 83, 131, 178, 217, 242, 253],
    weights: [0.32, 0.56, 0.12],
    grain: 12,
    fine: 0.51,
    medium: 0.73,
    coarse: 0.58,
  },
  "hp5-plus-400": {
    ...base,
    curve: [9, 34, 64, 98, 133, 166, 197, 224, 247],
    weights: [0.23, 0.59, 0.18],
    grain: 9.7,
    fine: 0.63,
    medium: 0.69,
    coarse: 0.44,
  },
} as const satisfies Record<FilmId, unknown>;

export function recipeFor(film: FilmId, version: number) {
  if (film === legacyGold.id && version === legacyGold.version)
    return legacyGold;
  if (Object.hasOwn(prints, film)) {
    if (prints[film].version === version) return prints[film];
    if (previous[film].version === version) return previous[film];
  }
  throw Error("Unsupported rendering profile");
}

export function developmentRecipe(roll: {
  camera: string;
  cameraVersion: number;
  film: FilmId;
  filmVersion: number;
}) {
  const stock = recipeFor(roll.film, roll.filmVersion);
  if (roll.cameraVersion === 1) {
    if (
      stock.engine === "rolla-6" &&
      ["kodak-m35", "fujica-m1", "olympus-mju-ii"].includes(roll.camera)
    )
      return stock;
    if (roll.camera === "kodak-m35") return stock;
    if (roll.camera === "olympus-mju-ii")
      return { ...stock, engine: "rolla-5" as const };
    if (roll.camera === "fujica-m1")
      return { ...stock, engine: "rolla-4" as const };
  }
  throw Error("Unsupported camera profile");
}
