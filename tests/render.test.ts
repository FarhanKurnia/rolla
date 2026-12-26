import { films, type FilmId } from "../src/profiles/registry";
import { it, expect } from "vitest";
import { newRoll, type Opening } from "../src/domain/roll";
import { leak, plan, size, type Input } from "../src/rendering/plan";
import { respond } from "../src/rendering/response";

const input: Input = {
  roll: {
    ...newRoll("test", 1, "kodak-m35", "gold-200", 0),
    filmVersion: 1,
    saved: 6,
  },
  frame: {
    width: 300,
    height: 200,
    number: 3,
    rollId: "test",
    status: "captured",
    operation: "test-shot",
    original: "test-id",
    capturedAt: 0,
    orientation: "landscape",
    crop: { x: 0, y: 0, width: 300, height: 200 },
    simulation: {},
    device: { iso: 800 },
  },
  source: new Blob(["test"], { type: "image/jpeg" }),
};
const opening: Opening = {
  id: "leak",
  position: 3,
  transport: "manual",
  rewindProgress: 0,
  openedAt: 100,
  durationMs: 900,
  seed: "demo",
  version: 1,
};
const p = plan(input);
it("uses preserved Olympus spot correction only within bounds and checks DX against film ISO", () => {
  const roll = newRoll("test", 1, "olympus-mju-ii", "gold-200", 0);
  const recipe = (spotGain: number, dxISO = 200) =>
    plan({
      ...input,
      roll: { ...roll, saved: 6 },
      frame: {
        ...input.frame,
        simulation: { camera: roll.camera, spotGain, dxISO },
      },
    });
  const gray = (gain: number) =>
    mean(patch([110, 110, 110], 0.5, recipe(gain)))[0]!;
  expect(gray(1.45)).toBeGreaterThan(gray(1));
  expect(gray(0.65)).toBeLessThan(gray(1));
  expect(() => recipe(1, 800)).toThrow();
  expect(() => recipe(NaN)).toThrow();
  expect(() => recipe(1.46)).toThrow();
});
function patch(rgb: number[], light = 0.5, recipe = p) {
  const data = Uint8ClampedArray.from(
    { length: recipe.width * recipe.height * 4 },
    (_, i) => (i % 4 === 3 ? 255 : rgb[i % 4]!),
  );
  respond(data, 0, recipe, light);
  return data;
}
function mean(data: Uint8ClampedArray) {
  const totals = [0, 0, 0];
  for (let i = 0; i < data.length; i += 4)
    for (let c = 0; c < 3; c++) totals[c] = totals[c]! + data[i + c]!;
  return totals.map((n) => Math.round((n * 4) / data.length));
}
it("pins Gold and M35 independently from device metadata and refuses substitute recipes", () => {
  expect(p).toMatchObject({
    iso: 200,
    device: { iso: 800 },
    engine: "rolla-1",
    effects: [],
  });
  for (const changes of [
    { film: "portra-400" as const, filmVersion: 99 },
    { camera: "fujica-m1" as const },
    { cameraVersion: 2 },
    { filmVersion: 0 },
  ]) {
    expect(() =>
      plan({ ...input, roll: { ...input.roll, ...changes } } as Input),
    ).toThrow();
  }
  expect(() =>
    plan({
      ...input,
      frame: { ...input.frame, status: "deleted" },
    } as unknown as Input),
  ).toThrow();
  expect(() =>
    plan({ ...input, frame: { ...input.frame, crop: { ...p.crop, x: 3 } } }),
  ).toThrow();
  expect(size(600, 400, false, 12000000)).toEqual({ width: 600, height: 400 });
  expect(size(3000, 4500, true, 6000000)).toEqual({
    width: 2000,
    height: 3000,
  });
});
it("records a v1 gray ramp, warm highlights, complexion, foliage, blue and indoor patches", () => {
  const palette = [
    [0, 0, 0],
    [40, 40, 40],
    [128, 128, 128],
    [210, 210, 210],
    [255, 255, 255],
    [78, 49, 36],
    [160, 98, 74],
    [227, 181, 153],
    [43, 102, 39],
    [88, 156, 228],
    [231, 157, 80],
  ];
  expect(palette.map((rgb) => mean(patch(rgb)))).toMatchSnapshot();
});
it("balances deterministic texture and holds shadow separation in low light", () => {
  const mid = patch([120, 120, 120]);
  const dark = mean(patch([55, 55, 55], 0.06))[0]!;
  expect(dark).toBeLessThan(mean(patch([55, 55, 55]))[0]!);
  expect(dark).toBeGreaterThan(mean(patch([28, 28, 28], 0.06))[0]!);
  const center = mid
    .slice(4 * (300 * 100 + 130), 4 * (300 * 100 + 170))
    .filter((_, i) => i % 4 === 1);
  expect(new Set(center).size).toBeGreaterThan(3);
  expect(Math.max(...center) - Math.min(...center)).toBeLessThan(14);
  const repeat = patch([120, 120, 120]);
  expect(mid.every((v, i) => v === repeat[i])).toBe(true);
  const other = patch([120, 120, 120], 0.5, { ...p, seed: p.seed + 1 });
  expect(mid.some((v, i) => v !== other[i])).toBe(true);
});
it("targets the current frame and its two neighbors only, following transport and rewind", () => {
  const effect = leak(opening, 3)!;
  expect(leak(opening, 1)).toBeUndefined();
  expect(leak(opening, 5)).toBeUndefined();
  expect(leak(opening, 2)?.amount).toBeCloseTo(effect.amount * 0.32);
  expect(leak(opening, 4)?.amount).toBeCloseTo(effect.amount * 0.32);
  expect(leak({ ...opening, transport: "ready" }, 4)?.center).toBe(4);
  expect(
    leak(
      { ...opening, transport: "rewinding", position: 6, rewindProgress: 0.5 },
      3,
    )?.center,
  ).toBe(3);
  expect(leak({ ...opening, rewindProgress: 1 }, 3)).toBeUndefined();
  const long = leak({ ...opening, durationMs: 50000 }, 3)!;
  expect(long.amount).toBeGreaterThan(effect.amount);
  const gray = [80, 80, 80];
  const base = mean(patch(gray))[0]!;
  const affected = (n: number) =>
    mean(patch(gray, 0.5, { ...p, effects: [leak(opening, n)!] }))[0]!;
  expect(affected(2)).toBeGreaterThan(base);
  expect(affected(3)).toBeGreaterThan(affected(2));
  expect(affected(3)).toBeLessThan(160);
  const repeated = patch(gray, 0.5, { ...p, effects: Array(30).fill(long) });
  expect(mean(repeated)[0]).toBeLessThan(190);
  expect(mean(repeated)[2]).toBeLessThan(105);
});

it("keeps new Gold texture repeatable across strips and separate from the original recipe", () => {
  const roll = newRoll("test", 1, "kodak-m35", "gold-200", 0);
  const recipe = plan({ ...input, roll: { ...roll, saved: 6 } });
  expect(recipe).toMatchObject({ engine: "rolla-6", filmVersion: 3 });
  const pixels = patch([118, 118, 118], 0.5, recipe);
  const start = 128 * recipe.width * 4;
  const rest = new Uint8ClampedArray(pixels.length - start).fill(118);
  respond(rest, 128, recipe, 0.5);
  expect(rest.every((v, i) => v === pixels[start + i])).toBe(true);
  const repeat = patch([118, 118, 118], 0.5, recipe);
  expect(pixels.every((v, i) => v === repeat[i])).toBe(true);
  const old = patch([118, 118, 118]);
  expect(old.some((v, i) => v !== pixels[i])).toBe(true);
  const white = patch([255, 255, 255], 0.5, recipe);
  const range = (sample: Uint8ClampedArray) => {
    const row = sample
      .slice(4 * 300 * 100, 4 * 300 * 101)
      .filter((_, i) => i % 4 === 1);
    return Math.max(...row) - Math.min(...row);
  };
  expect(range(pixels)).toBeGreaterThan(range(white));
});

for (const legacy of [true, false])
  it(
    legacy
      ? "pins six stock responses including skin, foliage, shadows and sky independently of sensor ISO"
      : "pins rolla-6 print responses and checks skin, foliage, shadows and sky",
    () => {
      const chart = [
        [35, 35, 35],
        [128, 128, 128],
        [225, 225, 225],
        [70, 43, 32],
        [156, 100, 77],
        [230, 185, 160],
        [42, 120, 45],
        [81, 146, 220],
        [212, 147, 70],
      ];
      const samples = new Map<FilmId, number[][]>();
      for (const film of Object.keys(films) as FilmId[]) {
        const roll = { ...newRoll("test", 1, "kodak-m35", film, 0), saved: 3 };
        if (legacy) roll.filmVersion = film === "gold-200" ? 2 : 1;
        const recipe = plan({ ...input, roll });
        expect(recipe).toMatchObject({
          film,
          iso: films[film].iso,
          device: { iso: 800 },
          filmVersion: roll.filmVersion,
        });
        const values = chart.map((rgb) => mean(patch(rgb, 0.5, recipe)));
        samples.set(film, values);
        if (films[film].type === "black-and-white") {
          const data = patch([85, 140, 210], 0.5, {
            ...recipe,
            effects: [leak(opening, 3)!],
          });
          expect(
            data.every((v, i) => i % 4 === 3 || v === data[i - (i % 4)]),
          ).toBe(true);
        }
      }
      const contrasts = (id: FilmId) =>
        samples.get(id)![2]![0]! - samples.get(id)![0]![0]!;
      expect(
        contrasts("tri-x-400") - contrasts("hp5-plus-400"),
      ).toBeGreaterThan(20);
      expect(
        new Set([...samples.values()].map((v) => JSON.stringify(v))).size,
      ).toBe(6);
      expect(
        Object.fromEntries(
          [...samples].map(([id, values]) => [
            id +
              " v" +
              (legacy ? (id === "gold-200" ? 2 : 1) : films[id].version),
            values.map((row) => row.join(",")),
          ]),
        ),
      ).toMatchSnapshot();
    },
  );

it("separates print grain and keeps warm patches in red-green-blue order", () => {
  const spread = new Map<FilmId, number>();
  for (const film of Object.keys(films) as FilmId[]) {
    const recipe = plan({
      ...input,
      roll: { ...newRoll("test", 1, "kodak-m35", film, 0), saved: 6 },
    });
    expect(recipe.engine).toBe("rolla-6");
    const gray = patch([128, 128, 128], 0.5, recipe);
    const center = mean(gray)[1]!;
    let variance = 0;
    for (let i = 1; i < gray.length; i += 4)
      variance += (gray[i]! - center) ** 2;
    spread.set(film, Math.sqrt(variance / (gray.length / 4)));
    if (films[film].type === "color-negative") {
      for (const rgb of [
        [70, 43, 32],
        [156, 100, 77],
        [230, 185, 160],
      ]) {
        const [r, g, b] = mean(patch(rgb, 0.5, recipe));
        expect(r!).toBeGreaterThan(g!);
        expect(g!).toBeGreaterThan(b!);
        expect(r!).toBeLessThan(252);
        expect(Math.abs(r! - b! - (rgb[0]! - rgb[2]!))).toBeLessThan(19);
      }
    }
  }
  expect(spread.get("tri-x-400")!).toBeGreaterThan(
    spread.get("hp5-plus-400")! * 1.2,
  );
  expect(spread.get("ultramax-400")!).toBeGreaterThan(
    spread.get("portra-400")! * 1.3,
  );
});

it("preserves earlier print engines on loaded rolls from all three cameras", () => {
  for (const film of Object.keys(films) as FilmId[]) {
    for (const camera of [
      "kodak-m35",
      "fujica-m1",
      "olympus-mju-ii",
    ] as const) {
      const roll = {
        ...newRoll("test", 1, camera, film, 0),
        saved: 6,
        filmVersion: film === "gold-200" ? 2 : 1,
      };
      const frame = {
        ...input.frame,
        simulation: {
          camera,
          weather: "cloud",
          spotGain: 1,
          dxISO: films[film].iso,
        },
      };
      expect(plan({ ...input, roll, frame }).engine).toBe(
        camera === "olympus-mju-ii"
          ? "rolla-5"
          : camera === "fujica-m1"
            ? "rolla-4"
            : film === "gold-200"
              ? "rolla-2"
              : "rolla-3",
      );
    }
  }
});

it("applies warm edge light before the stock, preserves monochrome and rejects stacking", () => {
  const printLeak = {
    version: 1,
    frame: 3,
    edge: "left",
    position: 0.5,
    width: 0.15,
    length: 0.4,
    amount: 0.36,
    green: 0.42,
    strong: true,
  } as const;
  const frame = plan({ ...input, printLeak });
  const base = patch([90, 90, 90]);
  const result = patch([90, 90, 90], 0.5, frame);
  const edge = 300 * 100 * 4;
  expect(result[edge]! - base[edge]!).toBeGreaterThan(30);
  expect(result[edge]!).toBeGreaterThan(result[edge + 1]!);
  expect(result[edge + 1]!).toBeGreaterThan(result[edge + 2]!);
  expect(result.slice(edge + 600, edge + 1200)).toEqual(
    base.slice(edge + 600, edge + 1200),
  );
  const tail = new Uint8ClampedArray(72 * 300 * 4).fill(90);
  respond(tail, 128, frame, 0.5);
  expect(tail.every((v, i) => v === result[i + 128 * 300 * 4])).toBe(true);
  const mono = patch([90, 90, 90], 0.5, {
    ...frame,
    film: "tri-x-400",
    filmVersion: 2,
  });
  expect(mono[edge]).toEqual(mono[edge + 1]);
  expect(mono[edge]).toEqual(mono[edge + 2]);
  expect(() =>
    plan({
      ...input,
      printLeak,
      roll: {
        ...input.roll,
        session: { ...input.roll.session, openings: [opening] },
      },
    }),
  ).toThrow();
});
