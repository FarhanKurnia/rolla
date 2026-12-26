import { writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import { createServer } from "vite";
import assert from "node:assert/strict";

const server = await createServer({ server: { host: "127.0.0.1", port: 0 } });
let browser;
try {
  await server.listen();
  browser = await chromium.launch({ channel: "chrome" });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.goto(
    server.resolvedUrls.local[0] + "tests/rendering-fixtures/rocket.jpg",
  );
  const rows = await page.evaluate(async () => {
    const { newRoll } = await import("/src/domain/roll.ts");
    const { leakSchedule } = await import("/src/rendering/printLeak.ts");
    const { renderFrame } = await import("/src/rendering/index.ts");
    const { render } = await import("/src/rendering/render.ts");
    const { framing } = await import("/src/platform/shooting.ts");
    const url = async (blob) =>
      new Promise((resolve) => {
        const r = new FileReader();
        r.onload = () => resolve(r.result);
        r.readAsDataURL(blob);
      });
    const source = await (
      await fetch("/tests/rendering-fixtures/rocket.jpg")
    ).blob();
    const bitmap = await createImageBitmap(source);
    const { width, height } = bitmap;
    bitmap.close();
    const rows = [];
    for (const film of ["gold-200", "hp5-plus-400"]) {
      const roll = { ...newRoll("sample", 1, "kodak-m35", film, 0), saved: 1 };
      const frame = {
        operation: "test",
        original: "source",
        rollId: "sample",
        number: 1,
        status: "captured",
        width,
        height,
        orientation: "landscape",
        crop: framing(width, height, false),
        simulation: {},
        device: {},
        capturedAt: 1,
      };
      const input = { roll, frame, source };
      const samples = [await url((await renderFrame(input)).image)];
      for (const strong of [false, true]) {
        let effect;
        for (let i = 0; i < 500; i++) {
          const seed = "review" + i;
          const light = leakSchedule(
            { ...roll, job: { printLight: { version: 1, seed } } },
            new Set(),
          ).choose(1, 0);
          if (
            light.strong === strong &&
            light.edge === "left" &&
            light.position > 0.3 &&
            light.position < 0.8
          ) {
            effect = light;
            break;
          }
        }
        if (!effect) throw Error("Missing example");
        const trial = { ...input, printLeak: effect };
        const result = await renderFrame(trial);
        const image = await url(result.image);
        if (image !== (await url((await render(trial, 6000000, false)).image)))
          throw Error("Different CPU output");
        samples.push(image);
      }
      rows.push(samples);
    }
    return rows;
  });
  for (const row of rows) assert.equal(new Set(row).size, 3);
  if (process.env.ROLLA_SHOTS) {
    const html = `<!doctype html><html lang="id"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Rolla · Light leak</title><style>body{margin:20px auto;max-width:660px;padding:0 14px;background:#11110f;color:#faf2e5;font:16px system-ui}strong{color:#ffbc19}h1{letter-spacing:-.05em;margin:10px 0}p,footer{color:#c6c2b6;font-size:14px}div{display:grid;grid-template-columns:1fr 1fr;gap:8px}figure{margin:0 0 10px}img{width:100%;border-radius:5px}figcaption{font-size:13px}</style><strong>Rolla. / M35</strong><h1>Light leak</h1><p>Kiri · Gold 200 ·  Kanan · HP5 Plus 400</p><div>${["Tanpa efek", "Tipis", "Lebih kuat"].map((label, i) => rows.map((row) => '<figure><img src="' + row[i] + '"><figcaption>' + label + "</figcaption></figure>").join("")).join("")}</div><footer>Contoh simulasi di tepi kiri. Posisi dan kekuatan berubah untuk setiap roll. Foto uji SpaceX dari scikit-image 0.22.0.</footer></html>`;
    await writeFile("dist/light-leak.html", html);
    await page.goto(new URL("../dist/light-leak.html", import.meta.url).href);
    await page.screenshot({
      path: process.env.ROLLA_SHOTS + "/leaks.png",
      fullPage: true,
    });
  }
  console.log("Color and monochrome edge light match across worker and CPU");
} finally {
  await browser?.close();
  await server.close();
}
