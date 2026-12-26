import assert from "node:assert/strict";
import { createServer, build } from "vite";
import { chromium } from "playwright";
import { resolve } from "node:path";

await build({
  configFile: false,
  logLevel: "error",
  build: {
    write: false,
    rollupOptions: {
      input: resolve("src/rendering/index.ts"),
      preserveEntrySignatures: "strict",
    },
  },
});
const server = await createServer({ server: { host: "127.0.0.1", port: 0 } });
let browser;
try {
  await server.listen();
  browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  const page = await browser.newPage();
  page.on("pageerror", (e) => console.log(e.message));
  await page.goto(
    server.resolvedUrls.local[0] + "tests/rendering-fixtures/coffee.png",
  );
  const report = await page.evaluate(async () => {
    const { renderFrame } = await import("/src/rendering/index.ts");
    const { render } = await import("/src/rendering/render.ts");
    const { accelerator, soften } = await import("/src/rendering/optics.ts");
    const { framing } = await import("/src/platform/shooting.ts");
    const hash = async (blob) =>
      Array.from(
        new Uint8Array(
          await crypto.subtle.digest("SHA-256", await blob.arrayBuffer()),
        ),
      ).join("-");
    const results = [];
    const roll = {
      id: "sample",
      camera: "kodak-m35",
      cameraVersion: 1,
      film: "gold-200",
      filmVersion: 2,
      saved: 1,
      session: {},
    };
    function job(source, width, height, portrait = false) {
      return {
        roll,
        source,
        frame: {
          operation: "fixture",
          number: 1,
          status: "captured",
          rollId: roll.id,
          original: "source",
          width,
          height,
          orientation: portrait ? "portrait" : "landscape",
          crop: framing(width, height, portrait),
          device: { iso: 800 },
          simulation: {},
          capturedAt: 0,
        },
      };
    }
    for (const name of ["astronaut.png", "coffee.png", "rocket.jpg"]) {
      const source = await (
        await fetch("/tests/rendering-fixtures/" + name)
      ).blob();
      const before = await hash(source);
      const bitmap = await createImageBitmap(source);
      const input = job(
        source,
        bitmap.width,
        bitmap.height,
        name === "astronaut.png",
      );
      bitmap.close();
      const a = await renderFrame(input),
        b = await renderFrame(input);
      const fallback = await render(input, 6000000, false);
      const digest = await hash(a.image);
      if (
        digest !== (await hash(b.image)) ||
        digest !== (await hash(fallback.image))
      )
        throw Error("Renderer mismatch " + name);
      if (before !== (await hash(source)) || before === digest)
        throw Error("Original integrity");
      const output = await createImageBitmap(a.image),
        thumb = await createImageBitmap(a.thumbnail);
      if (
        Math.max(thumb.width, thumb.height) > 384 ||
        a.image.type !== "image/jpeg"
      )
        throw Error("Invalid output");
      const canvas = document.createElement("canvas");
      canvas.width = output.width;
      canvas.height = output.height;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(output, 0, 0);
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      let clipped = 0;
      for (let i = 0; i < data.length; i += 4)
        if (
          Math.max(data[i], data[i + 1], data[i + 2]) === 0 ||
          Math.min(data[i], data[i + 1], data[i + 2]) === 255
        )
          clipped++;
      results.push([
        name,
        output.width,
        output.height,
        a.provenance.execution,
        a.provenance.renderer,
        clipped / (data.length / 4),
      ]);
      output.close();
      thumb.close();
    }
    const original = OffscreenCanvas.prototype.getContext;
    let gl,
      loss = false;
    OffscreenCanvas.prototype.getContext = function (...args) {
      const context = original.apply(this, args);
      if (args[0] === "webgl2") gl = context;
      return context;
    };
    try {
      const gpu = accelerator(16);
      const input = Uint8ClampedArray.from(
        { length: 16 * 6 * 4 },
        (_, i) => i % 256,
      );
      const cpu = new Uint8ClampedArray(16 * 4 * 4),
        gpuResult = cpu.slice();
      soften(input, 16, 4, cpu);
      gpu.run(input, 16, 4, gpuResult);
      if (cpu.some((v, i) => v !== gpuResult[i]))
        throw Error("Optical mismatch");
      gl.getExtension("WEBGL_lose_context").loseContext();
      try {
        gpu.run(input, 16, 4, gpuResult);
      } catch {
        loss = true;
      }
      gpu.dispose();
      const sample = job(
        await (await fetch("/tests/rendering-fixtures/coffee.png")).blob(),
        600,
        400,
      );
      const expected = await render(sample, 6000000, false);
      let calls = 0;
      OffscreenCanvas.prototype.getContext = function (...args) {
        const context = original.apply(this, args);
        if (args[0] === "webgl2") {
          const draw = context.drawArrays.bind(context);
          context.drawArrays = (...args) => {
            if (++calls === 2)
              context.getExtension("WEBGL_lose_context").loseContext();
            else draw(...args);
          };
        }
        return context;
      };
      const recovered = await render(sample, 6000000, true);
      if (
        calls !== 2 ||
        recovered.provenance.renderer !== "webgl2-canvas" ||
        recovered.provenance.acceleratedRows !== 128 ||
        (await hash(recovered.image)) !== (await hash(expected.image))
      )
        throw Error("Mid-frame recovery failed");
    } finally {
      OffscreenCanvas.prototype.getContext = original;
    }
    const large = new OffscreenCanvas(4500, 3000);
    const paint = large.getContext("2d");
    const ramp = paint.createLinearGradient(0, 0, 4500, 3000);
    ramp.addColorStop(0, "#142336");
    ramp.addColorStop(1, "#f6e1ab");
    paint.fillStyle = ramp;
    paint.fillRect(0, 0, 4500, 3000);
    const sample = job(
      await large.convertToBlob({ type: "image/jpeg" }),
      4500,
      3000,
    );
    large.width = large.height = 1;
    const started = performance.now();
    const big = await render(sample, 12000000, false);
    const pixels = big.provenance.width * big.provenance.height;
    return {
      results,
      loss,
      pixels,
      ms: Math.round(performance.now() - started),
    };
  });
  console.log(report);
  assert.ok(
    report.loss && report.pixels > 11900000 && report.pixels <= 12000000,
  );
  for (const [name, w, h, execution, renderer, clip] of report.results) {
    assert.equal(execution, "worker");
    assert.equal(renderer, "webgl2");
    assert.equal(w / h, name === "astronaut.png" ? 2 / 3 : 3 / 2);
    assert.ok(clip < 0.01);
  }
} finally {
  await browser?.close();
  await server.close();
}
