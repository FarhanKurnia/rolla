import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createServer } from "vite";
import { chromium } from "playwright";

const server = await createServer({ server: { host: "127.0.0.1", port: 0 } });
let browser;
try {
  await server.listen();
  browser = await chromium.launch({
    channel: "chrome",
    args: [
      "--use-fake-device-for-media-stream",
      "--use-fake-ui-for-media-stream",
    ],
  });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  page.setDefaultTimeout(10000);
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(server.resolvedUrls.local[0]);
  await page.goto(new URL("/camera-test", server.resolvedUrls.local[0]).href);
  const click = (name) => page.getByRole("button", { name }).click();
  const wait = (text) =>
    page.getByText(text, { exact: false }).first().waitFor();
  await wait("No test photo saved");
  await click("Start camera");
  await wait("Live preview");
  await click("Save test photo");
  await wait("Saved. Reload");
  const downloading = page.waitForEvent("download");
  await click("Export report");
  const data = JSON.parse(
    await readFile(await (await downloading).path(), "utf8"),
  );
  assert.match(data["Saved pixels"], /^\d+ × \d+$/);
  assert.ok(data["File bytes"] > 0);
  assert.doesNotMatch(JSON.stringify(data), /deviceId|groupId|base64|blob:/i);
  console.log(data["Saved via"], data["Saved pixels"]);
  await page.reload();
  await wait("Restored and decoded");
  assert.ok(await page.getByText("Save test photo").isDisabled());
  page.on("dialog", (dialog) => dialog.accept());
  await click("Delete test photo");
  await wait("Test photo deleted");
  await page.getByLabel("Force video frame").check();
  await click("Start camera");
  await wait("Live preview");
  await click("Save test photo");
  await wait("Saved. Reload");
  await page.getByText("Video frame", { exact: true }).waitFor();
  await page.evaluate(() => window.dispatchEvent(new Event("pagehide")));
  await wait("Session paused");
  assert.ok(await page.locator("video").evaluate((v) => v.srcObject === null));
  await click("Delete test photo");
  await wait("Test photo deleted");
  await page.reload();
  await wait("No test photo saved");
  const jpeg = page.waitForEvent("download");
  await click("Export test JPEG");
  const bytes = await readFile(await (await jpeg).path());
  assert.equal(bytes.readUInt16BE(0), 0xffd8);
  await page.evaluate(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      throw new DOMException("Denied", "NotAllowedError");
    };
  });
  await click("Start camera");
  await wait("Camera access blocked");
  assert.deepEqual(errors, []);
  console.log("Report, reload, deletion, Canvas and pause passed");
} finally {
  await browser?.close();
  await server.close();
}
