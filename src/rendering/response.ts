import { intensity } from "./printLeak";
import { recipeFor } from "../profiles/recipes";
import { m35Optics as optics } from "../profiles/gold200";
import type { Plan } from "./plan";

const clamp = (x: number) => Math.min(1, Math.max(0, x));
function tone(x: number, stock: ReturnType<typeof recipeFor>) {
  const t = clamp(x / 255) * (stock.curve.length - 1);
  const i = Math.min(stock.curve.length - 2, Math.floor(t));
  return stock.curve[i]! + (t - i) * (stock.curve[i + 1]! - stock.curve[i]!);
}
function noise(input: number) {
  let v = Math.imul(input ^ (input >>> 16), 0x7feb352d);
  v = Math.imul(v ^ (v >>> 15), 0x846ca68b);
  return ((v ^ (v >>> 16)) >>> 0) / 4294967296 - 0.5;
}
// Interpolate seeded noise in image coordinates at a fraction of the long edge.
// The second layer uses rotated axes so that the cells do not form a visible grid.
function field(x: number, y: number, seed: number) {
  const ix = Math.floor(x),
    iy = Math.floor(y);
  const u = x - ix,
    v = y - iy;
  const tx = u * u * (3 - 2 * u),
    ty = v * v * (3 - 2 * v);
  const row = Math.imul(iy, 65537) + ix;
  const a = noise(row ^ seed),
    b = noise((row + 1) ^ seed);
  const c = noise((row + 65537) ^ seed),
    d = noise((row + 65538) ^ seed);
  const upper = a + (b - a) * tx;
  return (upper + (c + (d - c) * tx - upper) * ty) * 4.65;
}

// One shared response for both optical paths. Coordinates stay absolute across tiles.
export function respond(
  data: Uint8ClampedArray,
  yStart: number,
  p: Plan,
  average: number,
) {
  const { width, height, seed, effects } = p;
  const stock = recipeFor(p.film, p.filmVersion);
  const edge = Math.max(width, height);
  const scale = "scale" in stock ? stock.scale : 1;
  const medium = 1 / (Math.max(1.25, edge / 1250) * scale);
  const coarse = 1 / (Math.max(2.1, edge / 570) * scale);
  const olympus = p.camera === "olympus-mju-ii";
  const spot = olympus ? Number(p.simulation.spotGain) : 1;
  const m1 = p.camera === "fujica-m1";
  // Artistic brightness adjustment on processed pixels, independent of sensor ISO.
  const weather = p.simulation.weather === "sun" ? -0.14 : 0.14;
  const low = optics.shadowLoss * clamp((0.42 - average) / 0.34);
  const grain =
    stock.grain *
    Math.min(1, Math.max(0.58, Math.sqrt((width * height) / 6000000)));
  for (let i = 0; i < data.length; i += 4) {
    const pixel = i / 4;
    const x = ((pixel % width) + 0.5) / width,
      y = (yStart + Math.floor(pixel / width) + 0.5) / height;
    const radius = 2 * ((x - 0.5) ** 2 + (y - 0.5) ** 2);
    let r = data[i]!,
      g = data[i + 1]!,
      b = data[i + 2]!;
    const luma = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
    const gain = olympus
      ? 1 + (spot - 1) * (1 - luma)
      : m1
        ? 1 + weather * (1 - luma)
        : (1 - optics.edgeFalloff * radius * radius) * (1 - low * (1 - luma));
    r *= gain;
    g *= gain;
    b *= gain;
    let exposureBudget = 0.86;
    for (const event of effects) {
      const edge = (event.left ? x : 1 - x) / event.spread;
      const a = Math.min(
        exposureBudget,
        event.amount *
          Math.exp(-edge * edge) *
          (0.76 + 0.24 * Math.cos(y * 5 + (event.seed % 13))),
      );
      exposureBudget -= a;
      r += (255 - r) * a;
      g += (255 - g) * a * 0.42;
      b += (255 - b) * a * 0.12;
      if (exposureBudget <= 0) break;
    }
    if (p.printLeak) {
      const glow = intensity(p.printLeak, x, y);
      const mono = "weights" in stock;
      r += (255 - r) * glow;
      g += (255 - g) * glow * (mono ? 1 : p.printLeak.green);
      b += (255 - b) * glow * (mono ? 1 : 0.06);
    }
    const gray = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    const warmth = clamp((gray - 38) / 164) * clamp((264 - gray) / 42);
    const index = (pixel + yStart * width) ^ seed;
    const fine = (noise(index) + noise(index ^ 0x238faca1)) * 2.45;
    let texture = fine * grain * (0.42 + 2.32 * luma * (1 - luma));
    if ("fine" in stock) {
      const px = pixel % width,
        py = yStart + Math.floor(pixel / width);
      const mid = field(px * medium, py * medium, seed ^ 0x13c687);
      const broad = field(
        (px * 0.8 + py * 0.6) * coarse,
        (py * 0.8 - px * 0.6) * coarse,
        seed ^ 0x7814bea,
      );
      const envelope = 0.18 + 0.82 * clamp((1 - luma) * luma * 4.2);
      texture =
        (stock.fine * fine + stock.medium * mid + stock.coarse * broad) *
        stock.grain *
        envelope;
    }
    if ("weights" in stock) {
      const [red, green, blue] = stock.weights;
      const value = tone(r * red + g * green + b * blue, stock) + texture;
      data[i] = data[i + 1] = data[i + 2] = value;
      data[i + 3] = 255;
      continue;
    }
    if ("chroma" in stock) {
      // Smoothly limit shifts in warm reds and oranges across brightness levels.
      // This is a hue range, not a face detector.
      const warm =
        clamp((r - g) / 24) * clamp((g - b) / 14) * clamp((b + 65) / 100);
      const protection = 1 - 0.68 * warm;
      const leaf = Math.max(0, g - Math.max(r, b));
      const blue = Math.max(0, b - Math.max(r, g));
      const shadow = clamp((150 - gray) / 100) * clamp(gray / 40) * protection;
      const light =
        clamp((gray - 50) / 139) * clamp((257 - gray) / 42) * protection;
      const level = tone(gray, stock);
      const red =
        (r - gray) * (1 + (stock.chroma[0] - 1) * protection) +
        stock.shadows[0] * shadow +
        stock.highlights[0] * light +
        stock.foliage[0] * leaf +
        stock.sky[0] * blue;
      const green =
        (g - gray) * (1 + (stock.chroma[1] - 1) * protection) +
        stock.shadows[1] * shadow +
        stock.highlights[1] * light +
        stock.foliage[1] * leaf +
        stock.sky[1] * blue;
      const blueOffset =
        (b - gray) * (1 + (stock.chroma[2] - 1) * protection) +
        stock.shadows[2] * shadow +
        stock.highlights[2] * light +
        stock.foliage[2] * leaf +
        stock.sky[2] * blue;
      // Compress all three channels together at the gamut boundary.
      const fit = Math.min(
        1,
        (253 - level) / Math.max(1, red, green, blueOffset),
        (level - 2) / Math.max(1, -red, -green, -blueOffset),
      );
      data[i] = level + red * fit + texture;
      data[i + 1] = level + green * fit + texture;
      data[i + 2] = level + blueOffset * fit + texture;
      data[i + 3] = 255;
      continue;
    }
    if ("mix" in stock) {
      const foliage = Math.max(0, g - Math.max(r, b));
      r = gray + (r - gray) * stock.mix[0];
      g = gray + (g - gray) * stock.mix[1] + stock.green * foliage;
      b = gray + (b - gray) * stock.mix[2];
    }
    data[i] =
      tone(gray + (r - gray) * stock.saturation, stock) +
      stock.warmth[0] * warmth +
      texture;
    data[i + 1] =
      tone(gray + (g - gray) * stock.saturation, stock) +
      stock.warmth[1] * warmth +
      texture;
    data[i + 2] =
      tone(gray + (b - gray) * stock.saturation, stock) +
      stock.warmth[2] * warmth +
      texture;
    data[i + 3] = 255;
  }
}
