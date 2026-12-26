import assert from "node:assert/strict";
import { createServer } from "vite";
import { chromium } from "playwright";

const server = await createServer({ server: { host: "127.0.0.1", port: 0 } });
let browser;
try {
  await server.listen();
  browser = await chromium.launch({ channel: "chrome" });
  for (const [width, height] of [
    [390, 844],
    [320, 568],
    [430, 932],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height },
      hasTouch: true,
      isMobile: true,
    });
    page.setDefaultTimeout(6000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.addInitScript(() => {
      navigator.mediaDevices.getUserMedia = () => {
        throw Error("Unexpected camera access");
      };
    });
    await page.goto(server.resolvedUrls.local[0]);
    const button = (name) =>
      page.getByRole("button", { name, exact: true }).click();
    const check = async (name, id) => {
      await page.getByRole("heading", { name, exact: true }).waitFor();
      await page.evaluate(() =>
        Promise.all(Array.from(document.images, (image) => image.decode())),
      );
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      if (process.env.ROLLA_SHOTS && width === 390)
        await page.screenshot({
          path: process.env.ROLLA_SHOTS + "/" + id + ".png",
          fullPage: true,
        });
    };
    await check("Rolla.", "welcome");
    await button("Get started");
    await check("How it works", "guide");
    await button("Continue");
    await check("Stored here", "privacy");
    await button("Choose a camera");
    await check("Choose a camera", "cameras");
    await page.reload();
    await page.getByRole("heading", { name: "Choose a camera" }).waitFor();
    assert.equal(await page.getByRole("radio").count(), 3);
    await button("Choose film");
    await check("Choose film", "films");
    assert.equal(await page.getByRole("radio").count(), 6);
    await button("Review roll");
    await check("Review roll", "review");
    await button("Back");
    await button("Back");
    await page.getByText("Olympus mju-II", { exact: true }).click();
    await button("Choose film");
    await page.getByText("Ilford HP5 Plus 400", { exact: true }).click();
    await button("Review roll");
    await button("Load film");
    await check("Load film", "overview");
    await page.reload();
    await page.getByText("Ilford HP5 Plus 400", { exact: true }).waitFor();
    await page.getByText("Olympus mju-II", { exact: true }).waitFor();
    await button("Change selection");
    await page.getByText("Fujica M1", { exact: true }).click();
    await button("Choose film");
    await button("Review roll");
    await button("Load film");
    await page.getByText("Fujica M1", { exact: true }).waitFor();
    await page
      .getByRole("button", { name: "Open back", exact: true })
      .waitFor();
    await page.reload();
    await page
      .getByRole("button", { name: "Open back", exact: true })
      .waitFor();
    await page.getByText("Fujica M1", { exact: true }).waitFor();
    assert.deepEqual(errors, []);
    console.log("Setup, restore and edit passed", width, height);
    await page.close();
  }
} finally {
  await browser?.close();
  await server.close();
}
