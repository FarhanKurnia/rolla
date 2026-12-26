import { recipeFor } from "../profiles/recipes";
import { plan, type Input } from "./plan";
import { accelerator, rows, soften } from "./optics";
import { respond } from "./response";

function surface(width: number, height: number) {
  const canvas =
    typeof document === "undefined"
      ? new OffscreenCanvas(width, height)
      : document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", {
    alpha: false,
    colorSpace: "srgb",
    willReadFrequently: true,
  }) as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null;
  if (!ctx) throw Error("Canvas unavailable");
  return {
    canvas,
    ctx,
    release: () => {
      canvas.width = canvas.height = 1;
    },
  };
}
type Surface = ReturnType<typeof surface>;
async function jpeg({ canvas }: Surface, quality: number) {
  const blob =
    "convertToBlob" in canvas
      ? await canvas.convertToBlob({ type: "image/jpeg", quality })
      : await new Promise<Blob | null>((done) =>
          canvas.toBlob(done, "image/jpeg", quality),
        );
  if (!blob?.size || blob.type !== "image/jpeg")
    throw Error("JPEG unavailable");
  return blob;
}

async function normalize(input: Input, { canvas, ctx }: Surface) {
  const { frame, source } = input;
  const crop = frame.crop;
  const url =
    typeof createImageBitmap === "undefined"
      ? URL.createObjectURL(source)
      : null;
  try {
    const image = url
      ? new Image()
      : await createImageBitmap(source, { imageOrientation: "from-image" });
    try {
      if ("decode" in image) {
        image.src = url!;
        await image.decode();
      }
      if (image.width !== frame.width || image.height !== frame.height)
        throw Error("Original dimensions changed");
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(
        image,
        crop.x,
        crop.y,
        crop.width,
        crop.height,
        0,
        0,
        canvas.width,
        canvas.height,
      );
    } finally {
      if ("close" in image) image.close();
    }
  } finally {
    if (url) URL.revokeObjectURL(url);
  }
}

function average({ canvas }: Surface) {
  const sample = surface(32, 32);
  try {
    sample.ctx.drawImage(canvas, 0, 0, 32, 32);
    const pixels = sample.ctx.getImageData(0, 0, 32, 32).data;
    let sum = 0;
    for (let i = 0; i < pixels.length; i += 4)
      sum +=
        0.2126 * pixels[i]! + 0.7152 * pixels[i + 1]! + 0.0722 * pixels[i + 2]!;
    return sum / (255 * 1024);
  } finally {
    sample.release();
  }
}

export async function render(input: Input, limit: number, preferGPU = true) {
  const recipe = plan(input, limit);
  const stock = recipeFor(recipe.film, recipe.filmVersion);
  const { width, height } = recipe;
  const output = surface(width, height);
  let gpu: ReturnType<typeof accelerator> | undefined;
  try {
    await normalize(input, output);
    const light = average(output);
    const m35 = recipe.camera === "kodak-m35";
    if (preferGPU && m35)
      try {
        gpu = accelerator(width);
      } catch {
        /* Canvas fallback */
      }
    let acceleratedRows = 0;
    const stride = width * 4;
    const previous = new Uint8ClampedArray(stride);
    const { ctx } = output;
    for (let y = 0; y < height; y += rows) {
      const h = Math.min(height - y, rows);
      if (!m35) {
        const strip = ctx.getImageData(0, y, width, h);
        respond(strip.data, y, recipe, light);
        ctx.putImageData(strip, 0, y);
        if (typeof document !== "undefined")
          await new Promise((done) => setTimeout(done, 0));
        continue;
      }
      const src = ctx.getImageData(0, y - 1, width, h + 2).data;
      if (y) src.set(previous);
      else src.copyWithin(0, stride, 2 * stride);
      previous.set(src.subarray(h * stride, (h + 1) * stride));
      if (y + h === height) src.set(previous, (h + 1) * stride);
      const strip = ctx.createImageData(width, h);
      if (gpu)
        try {
          gpu.run(src, width, h, strip.data);
          acceleratedRows += h;
        } catch {
          gpu.dispose();
          gpu = undefined;
        }
      if (!gpu) soften(src, width, h, strip.data);
      respond(strip.data, y, recipe, light);
      ctx.putImageData(strip, 0, y);
      if (typeof document !== "undefined")
        await new Promise((done) => setTimeout(done, 0));
    }
    const image = await jpeg(output, stock.jpegQuality);
    const scale = Math.min(1, 384 / Math.max(width, height));
    const thumb = surface(
      Math.round(width * scale),
      Math.round(height * scale),
    );
    try {
      thumb.ctx.imageSmoothingQuality = "high";
      thumb.ctx.drawImage(
        output.canvas,
        0,
        0,
        thumb.canvas.width,
        thumb.canvas.height,
      );
      return {
        image,
        thumbnail: await jpeg(thumb, stock.thumbnailQuality),
        provenance: {
          ...recipe,
          light,
          execution: typeof document === "undefined" ? "worker" : "main",
          renderer: gpu
            ? "webgl2"
            : acceleratedRows
              ? "webgl2-canvas"
              : "canvas",
          acceleratedRows,
          quality: stock.jpegQuality,
        },
      };
    } finally {
      thumb.release();
    }
  } finally {
    gpu?.dispose();
    output.release();
  }
}
export type Result = Awaited<ReturnType<typeof render>>;
