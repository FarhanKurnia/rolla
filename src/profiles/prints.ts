// Artistic print controls for processed sRGB, independent of device ISO.
// Vectors are RGB offsets or multipliers, not measured emulsion data.
type RGB = readonly [number, number, number];
type Print = {
  version: number;
  curve: readonly [
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
  ];
  grain: number;
  fine: number;
  medium: number;
  coarse: number;
  scale: number;
} & (
  | { weights: RGB }
  | {
      chroma: RGB;
      shadows: RGB;
      highlights: RGB;
      foliage: RGB;
      sky: RGB;
    }
);
const output = {
  engine: "rolla-6",
  jpegQuality: 0.96,
  thumbnailQuality: 0.9,
  version: 2,
} as const;
export const prints = {
  "gold-200": {
    ...output,
    version: 3,
    curve: [14, 35, 64, 98, 135, 174, 207, 231, 247],
    chroma: [1.08, 1.02, 1.01],
    shadows: [1, 2, 5],
    highlights: [12, 5, -14],
    foliage: [0.26, -0.05, -0.09],
    sky: [0.08, 0.04, -0.12],
    grain: 9.6,
    fine: 0.56,
    medium: 0.7,
    coarse: 0.5,
    scale: 1.05,
  },
  "ultramax-400": {
    ...output,
    curve: [6, 21, 48, 88, 134, 180, 218, 240, 250],
    chroma: [1.22, 1.08, 1.18],
    shadows: [-3, 1, 10],
    highlights: [5, 1, -3],
    foliage: [-0.05, 0.06, 0.08],
    sky: [-0.12, -0.1, 0.14],
    grain: 10.8,
    fine: 0.58,
    medium: 0.73,
    coarse: 0.48,
    scale: 1.15,
  },
  "portra-400": {
    ...output,
    curve: [17, 45, 80, 115, 149, 179, 205, 226, 244],
    chroma: [0.96, 0.89, 0.82],
    shadows: [6, 1, 4],
    highlights: [7, 1, -3],
    foliage: [0.14, -0.1, 0.08],
    sky: [0.1, 0.03, -0.09],
    grain: 7.1,
    fine: 0.77,
    medium: 0.52,
    coarse: 0.28,
    scale: 0.8,
  },
  c200: {
    ...output,
    curve: [9, 30, 62, 97, 132, 167, 202, 232, 249],
    chroma: [0.99, 1.06, 0.99],
    shadows: [-5, 5, 4],
    highlights: [-4, 5, 2],
    foliage: [-0.12, 0.17, 0.19],
    sky: [-0.12, 0.16, 0.01],
    grain: 8.6,
    fine: 0.65,
    medium: 0.69,
    coarse: 0.39,
    scale: 0.94,
  },
  "tri-x-400": {
    ...output,
    curve: [3, 12, 37, 78, 130, 184, 225, 245, 252],
    weights: [0.38, 0.55, 0.07],
    grain: 12.8,
    fine: 0.48,
    medium: 0.76,
    coarse: 0.61,
    scale: 1.32,
  },
  "hp5-plus-400": {
    ...output,
    curve: [13, 40, 74, 107, 137, 167, 195, 221, 244],
    weights: [0.21, 0.56, 0.23],
    grain: 9.8,
    fine: 0.67,
    medium: 0.67,
    coarse: 0.41,
    scale: 0.96,
  },
} as const satisfies Record<
  string,
  Print & Pick<typeof output, "engine" | "jpegQuality" | "thumbnailQuality">
>;
