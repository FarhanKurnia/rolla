/* global document, Path2D */
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import sizes from "./launch-sizes.json" with { type: "json" };

// Original Rolla monogram on a 512-unit grid. Keep the maskable version
// within the central safe circle, including the period.
const dir = new URL("../public/pwa/", import.meta.url);
await mkdir(dir, { recursive: true });
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage();
  async function render(name, width, height, mark) {
    const png = await page.evaluate(
      async ({ width, height, mark }) => {
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d", { alpha: false });
        ctx.fillStyle = "#11110f";
        ctx.fillRect(0, 0, width, height);
        ctx.translate((width - mark) / 2, (height - mark) / 2);
        ctx.scale(mark / 512, mark / 512);
        ctx.fillStyle = "#faf2e5";
        ctx.fill(
          new Path2D(
            "M103 403V109H238C310 109 352 144 352 204C352 246 331 275 295 290L364 403H279L220 302H179V403ZM179 172V241H232C260 241 275 229 275 206C275 183 260 172 232 172Z",
          ),
          "evenodd",
        );
        ctx.fillStyle = "#ffbc19";
        ctx.beginPath();
        ctx.arc(408, 369, 35, 0, Math.PI * 2);
        ctx.fill();
        return canvas.toDataURL("image/png").split(",")[1];
      },
      { width, height, mark },
    );
    await writeFile(new URL(name + ".png", dir), Buffer.from(png, "base64"));
  }
  for (const size of [32, 180, 192, 512])
    await render("rolla-" + size, size, size, size);
  await render("rolla-maskable", 512, 512, 448);
  for (const [w, h, ratio] of sizes) {
    for (const [x, y] of [
      [w, h],
      [h, w],
    ])
      await render(
        "launch-" + x * ratio + "x" + y * ratio,
        x * ratio,
        y * ratio,
        128 * ratio,
      );
  }
} finally {
  await browser.close();
}
