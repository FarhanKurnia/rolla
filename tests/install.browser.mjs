import assert from "node:assert/strict";
import { preview } from "vite";
import { chromium } from "playwright";
const server = await preview({
  configFile: false,
  preview: { host: "127.0.0.1", port: 0 },
});
let browser;
try {
  const root = server.resolvedUrls.local[0];
  browser = await chromium.launch({ channel: "chrome" });
  for (const apple of [true, false]) {
    const page = await browser.newPage({
      userAgent: apple
        ? "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1"
        : "Mozilla/5.0 (Linux; Android 14) Chrome/130 Mobile Safari/537.36",
      isMobile: true,
      hasTouch: true,
      viewport: { width: 320, height: 568 },
    });
    page.setDefaultTimeout(6500);
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(root + "install");
    await page
      .getByRole("heading", {
        name: apple ? "iPhone & iPad" : "Android",
        exact: true,
      })
      .waitFor();
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    const button = (name) => page.getByRole("button", { name, exact: true });
    if (apple) {
      await page.getByText(/no switch/).waitFor();
      assert.equal(await button("Install Rolla").count(), 0);
      await page.addInitScript(() =>
        Object.defineProperty(navigator, "standalone", { value: true }),
      );
      await page.reload();
      await page
        .getByRole("heading", { name: "Rolla is running standalone" })
        .waitFor();
      await page.getByRole("link", { name: "Open Rolla" }).click();
      for (const name of [
        "Get started",
        "Continue",
        "Choose a camera",
        "Archive & settings",
        "Settings",
      ])
        await button(name).click();
      await page.getByText("Standalone · Running as an app").waitFor();
      assert.equal(
        await page.getByRole("link", { name: "Install Rolla" }).count(),
        0,
      );
    } else {
      for (const outcome of ["dismissed", "accepted"]) {
        await page.evaluate((outcome) => {
          const event = new Event("beforeinstallprompt", { cancelable: true });
          event.userChoice = Promise.resolve({ outcome });
          event.prompt = async () => {
            window.prompts = (window.prompts ?? 0) + 1;
          };
          window.dispatchEvent(event);
        }, outcome);
        await button("Install Rolla").click();
        await page
          .getByText(
            outcome === "dismissed"
              ? /Installation cancelled/
              : /Request accepted/,
          )
          .waitFor();
        assert.equal(await button("Install Rolla").count(), 0);
      }
      assert.equal(await page.evaluate(() => window.prompts), 2);
      await page.evaluate(() =>
        window.dispatchEvent(new Event("appinstalled")),
      );
      await page.getByRole("heading", { name: "Rolla installed" }).waitFor();
      // Reopening an installed app creates a new standalone window. Chrome's
      // media emulation does not change the window's display-mode.
      await page.addInitScript(() => {
        const match = window.matchMedia.bind(window);
        window.matchMedia = (query) =>
          match(query === "(display-mode: standalone)" ? "all" : query);
      });
      await page.reload();
      await page
        .getByRole("heading", { name: "Rolla is running standalone" })
        .waitFor();
    }
    assert.deepEqual(errors, []);
    await page.close();
    console.log(
      apple
        ? "iPhone instructions and simulated Home Screen mode passed"
        : "Android instructions, simulated install events and standalone mode passed",
    );
  }
} finally {
  await browser?.close();
  await server.close();
}
