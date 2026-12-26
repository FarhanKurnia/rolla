import assert from "node:assert/strict";
import { createServer } from "vite";
import { chromium } from "playwright";
const server = await createServer({ server: { host: "127.0.0.1", port: 0 } });
let browser;
try {
  await server.listen();
  browser = await chromium.launch({ channel: "chrome" });
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [430, 932],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height },
      isMobile: true,
      hasTouch: true,
    });
    page.setDefaultTimeout(4000);
    await page.goto(server.resolvedUrls.local[0] + "m35-review");
    const tap = (name) => page.getByRole("button", { name, exact: true }).tap();
    for (const [angle, count] of Object.entries({
      Front: 3,
      Rear: 3,
      Top: 2,
      Base: 2,
      Open: 3,
    })) {
      await tap(angle);
      await page.getByRole("img", { name: new RegExp(angle) }).waitFor();
      const pins = page.locator("button[aria-label]");
      assert.equal(await pins.count(), count);
      assert.ok(
        await page.evaluate(() => {
          const boxes = Array.from(document.querySelectorAll("button"), (el) =>
            el.getBoundingClientRect(),
          );
          return (
            document.documentElement.scrollWidth <= innerWidth &&
            boxes.every(
              (b, i) =>
                b.width >= 44 &&
                b.height >= 44 &&
                b.left >= 0 &&
                b.right <= innerWidth &&
                boxes
                  .slice(i + 1)
                  .every(
                    (c) =>
                      b.right <= c.left ||
                      b.left >= c.right ||
                      b.bottom <= c.top ||
                      b.top >= c.bottom,
                  ),
            )
          );
        }),
        angle + " at " + width,
      );
      for (const pin of await pins.all()) {
        await pin.tap();
        assert.ok(
          (await page.locator("h2").innerText()).includes(
            await pin.getAttribute("aria-label"),
          ),
        );
      }
      await tap("Hide markers");
      assert.equal(await pins.count(), 0);
      if (process.env.ROLLA_SHOTS && width === 390)
        await page.screenshot({
          path: process.env.ROLLA_SHOTS + "/" + angle + ".png",
          fullPage: true,
        });
      await tap("Show markers");
    }
    await page.close();
    console.log("M35 review passed", width, height);
  }
} finally {
  await browser?.close();
  await server.close();
}
