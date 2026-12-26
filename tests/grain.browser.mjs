import assert from "node:assert/strict";
import { createServer } from "vite";
import { chromium } from "playwright";
const server = await createServer({ server: { host: "127.0.0.1", port: 0 } });
let browser;
try {
  await server.listen();
  browser = await chromium.launch({ channel: "chrome" });
  const page = await browser.newPage();
  await page.goto(
    server.resolvedUrls.local[0] + "tests/rendering-fixtures/coffee.png",
  );
  const rows = await page.evaluate(async () => {
    const { render } = await import("/src/rendering/render.ts");
    const { jpegCopy } = await import("/src/platform/copies.ts");
    const { newRoll } = await import("/src/domain/roll.ts");
    const rows = [];
    for (const width of [1500, 3000, 4242]) {
      const height = (width * 2) / 3;
      const chart = new OffscreenCanvas(width, height);
      const ctx = chart.getContext("2d");
      ctx.fillStyle = "#888";
      ctx.fillRect(0, 0, width, height);
      const source = await chart.convertToBlob({ type: "image/jpeg" });
      chart.width = chart.height = 1;
      const roll = {
        ...newRoll("chart", 1, "kodak-m35", "gold-200", 0),
        saved: 1,
      };
      const frame = {
        original: "src",
        operation: "grain-check",
        number: 1,
        status: "captured",
        rollId: roll.id,
        width,
        height,
        orientation: "landscape",
        crop: { x: 0, y: 0, width, height },
        device: {},
        simulation: {},
        capturedAt: 1,
      };
      const values = [];
      for (const filmVersion of new Set([1, roll.filmVersion])) {
        const result = await render(
          { source, roll: { ...roll, filmVersion }, frame },
          12000000,
          false,
        );
        const copy = await jpegCopy(
          result.image,
          "developed",
          frame.capturedAt,
        );
        const photo = await createImageBitmap(copy);
        const display = new OffscreenCanvas(390, 260);
        const small = display.getContext("2d");
        small.imageSmoothingQuality = "high";
        small.drawImage(photo, 0, 0, 390, 260);
        photo.close();
        const { data } = small.getImageData(95, 60, 200, 140);
        let squared = 0;
        for (let i = 4; i < data.length; i += 4) {
          if (i % 800 === 0) continue;
          const delta = data[i + 1] - data[i - 3];
          squared += delta * delta;
        }
        values.push({
          filmVersion,
          grain: Math.sqrt(squared / (199 * 140)),
          bytes: copy.size,
        });
      }
      rows.push({ width, values });
    }
    return rows;
  });
  console.log(JSON.stringify(rows));
  assert.equal(rows.length, 3);
  for (const row of rows) {
    const [old, current] = row.values;
    assert.equal(current.filmVersion, 3);
    assert.ok(
      current.grain > old.grain * 3 && current.grain < 9,
      "Visible texture without extreme noise",
    );
  }
  if (process.env.ROLLA_SHOTS) {
    await page.setViewportSize({ width: 780, height: 1040 });
    await page.evaluate(async () => {
      const { render } = await import("/src/rendering/render.ts");
      const { jpegCopy } = await import("/src/platform/copies.ts");
      const { newRoll } = await import("/src/domain/roll.ts");
      document.documentElement.innerHTML = "<head></head><body></body>";
      document.body.style.cssText =
        "display:grid;grid-template-columns:390px 390px;margin:0;background:#111";
      for (const name of ["astronaut.png", "coffee.png", "rocket.jpg"]) {
        const bitmap = await createImageBitmap(
          await (await fetch("/tests/rendering-fixtures/" + name)).blob(),
        );
        const portrait = bitmap.width === bitmap.height;
        const width = portrait ? 2000 : 3000,
          height = portrait ? 3000 : 2000;
        const canvas = new OffscreenCanvas(width, height);
        const s = Math.max(width / bitmap.width, height / bitmap.height);
        canvas
          .getContext("2d")
          .drawImage(
            bitmap,
            (width - bitmap.width * s) / 2,
            0,
            bitmap.width * s,
            bitmap.height * s,
          );
        bitmap.close();
        const source = await canvas.convertToBlob({
          type: "image/jpeg",
          quality: 0.96,
        });
        for (const version of [2, 3]) {
          const roll = {
            ...newRoll("chart", 1, "kodak-m35", "gold-200", 0),
            filmVersion: version,
            saved: 1,
          };
          const frame = {
            original: "src",
            operation: "grain-check",
            number: 1,
            status: "captured",
            rollId: roll.id,
            width,
            height,
            orientation: portrait ? "portrait" : "landscape",
            crop: { x: 0, y: 0, width, height },
            device: {},
            simulation: {},
            capturedAt: 1,
          };
          const copy = await jpegCopy(
            (await render({ source, roll, frame }, 6000000, false)).image,
            "developed",
            frame.capturedAt,
          );
          const photo = new Image();
          photo.src = URL.createObjectURL(copy);
          photo.style.cssText = "display:block;width:390px;height:auto";
          await photo.decode();
          document.body.append(photo);
        }
      }
    });
    await page.screenshot({
      path: process.env.ROLLA_SHOTS + "/grain.png",
      fullPage: true,
    });
  }
} finally {
  await browser?.close();
  await server.close();
}
