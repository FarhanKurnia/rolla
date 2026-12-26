// Artistic calibration values in sRGB, not measurements of an emulsion.
export const legacyGold = {
  id: "gold-200",
  version: 1,
  engine: "rolla-1",
  iso: 200,
  // Evenly spaced samples from black to white.
  curve: [6, 29, 61, 96, 131, 165, 197, 226, 250],
  saturation: 1.055,
  warmth: [6, 2, -6],
  grain: 3.4,
  jpegQuality: 0.95,
  thumbnailQuality: 0.84,
} as const;
export const gold200 = {
  ...legacyGold,
  version: 2,
  engine: "rolla-2",
  grain: 9,
  fine: 0.57,
  medium: 0.68,
  coarse: 0.48,
  jpegQuality: 0.96,
  thumbnailQuality: 0.9,
} as const;

export const m35Optics = {
  id: "kodak-m35",
  version: 1,
  edgeFalloff: 0.072,
  shadowLoss: 0.16,
  neighborWeight: 1,
  divisor: 16,
} as const;
