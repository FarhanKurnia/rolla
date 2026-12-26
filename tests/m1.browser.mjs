import assert from "node:assert/strict";
import { createServer } from "vite";
import { chromium } from "playwright";
const olympus = process.argv.includes("--olympus");
const model = olympus ? "olympus" : "m1";
const server = await createServer({ server: { host: "127.0.0.1", port: 0 } });
let browser;
try {
  await server.listen();
  browser = await chromium.launch({ channel: "chrome" });
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [430, 932],
    [844, 390],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height },
      isMobile: true,
      hasTouch: true,
    });
    page.setDefaultTimeout(4000);
    await page.goto(server.resolvedUrls.local[0] + model + "-review");
    await page
      .getByRole("img", {
        name: olympus ? /Olympus mju-II/ : /Black Fujica M1/,
      })
      .waitFor();
    async function checkBarrier(name) {
      if (!olympus || !["Closed", "Front"].includes(name)) return;
      await page.waitForFunction((open) => {
        const barrier = document.querySelector('[data-part="barrier"]');
        const optics = document.querySelector('[data-part="optics"]');
        const lens = document.querySelector('[data-part="lens"]');
        if (!barrier || !optics || !lens) return false;
        const b = barrier.getBoundingClientRect(),
          l = lens.getBoundingClientRect();
        return open
          ? getComputedStyle(optics).opacity === "1" && b.right < l.left
          : getComputedStyle(optics).opacity === "0" &&
              b.left < l.left &&
              b.right > l.left + l.width / 2;
      }, name === "Front");
    }
    if (olympus) {
      const art = page.getByRole("img");
      const box = await art.boundingBox();
      for (const [direction, name] of [
        [-1, "Front"],
        [1, "Closed"],
      ]) {
        const x = box.x + box.width * 0.5,
          y = box.y + box.height * 0.5;
        await page.mouse.move(x, y);
        await page.mouse.down();
        await page.mouse.move(x + direction * 70, y, { steps: 5 });
        await page.mouse.up();
        await page.getByRole("img", { name: new RegExp(name) }).waitFor();
        await checkBarrier(name);
      }
    }
    const pins = page.locator("button[aria-label]");
    assert.equal(await pins.count(), 0);
    if (process.env.ROLLA_SHOTS && width === 390)
      await page.screenshot({
        path: process.env.ROLLA_SHOTS + "/" + model + ".png",
        fullPage: true,
      });
    await page.getByRole("button", { name: "Show markers" }).tap();
    for (const [angle, count] of Object.entries(
      olympus
        ? { Closed: 1, Front: 3, Rear: 5, Top: 1, Base: 1, Inside: 3 }
        : {
            Front: 3,
            Rear: 3,
            Top: 5,
            Base: 1,
            "Open back": 4,
          },
    )) {
      await page.getByRole("button", { name: angle, exact: true }).tap();
      assert.equal(await pins.count(), count);
      await page.getByRole("img", { name: new RegExp(angle, "i") }).waitFor();
      await checkBarrier(angle);
      if (process.env.ROLLA_SHOTS && width === 390)
        await page.screenshot({
          path:
            process.env.ROLLA_SHOTS +
            "/" +
            model +
            "-" +
            angle.replace(" ", "") +
            ".png",
          fullPage: true,
        });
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
      );
      for (const pin of await pins.all()) {
        await pin.tap();
        assert.equal(
          await page.locator("h2").innerText(),
          await pin.getAttribute("aria-label"),
        );
      }
    }
    await page.getByText("Hide markers").tap();
    assert.equal(await pins.count(), 0);
    await page.getByRole("link", { name: /Rolla/ }).tap();
    await page.waitForURL(server.resolvedUrls.local[0]);
    console.log(model + " body review passed", width, height);
    await page.close();
  }
} finally {
  await browser?.close();
  await server.close();
}
