import assert from "node:assert/strict";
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
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(5500);
  await page.addInitScript(() => {
    const get = navigator.mediaDevices.getUserMedia.bind(
      navigator.mediaDevices,
    );
    window.requests = 0;
    navigator.mediaDevices.getUserMedia = (options) => {
      window.requests++;
      if (window.deny) throw new DOMException("blocked", "NotAllowedError");
      return get(options);
    };
  });
  const button = (name) => page.getByRole("button", { name, exact: true });
  const tap = async (name) => {
    await button(name).tap();
  };
  const wait = (text) =>
    page.getByText(text, { exact: false }).first().waitFor();
  const shot = async (name) => {
    if (process.env.ROLLA_SHOTS)
      await page.screenshot({
        path: process.env.ROLLA_SHOTS + "/" + name + ".png",
      });
  };
  const landscape = async () =>
    assert.ok(
      await page.locator("main").evaluate((el) => {
        const box = el.getBoundingClientRect();
        return (
          el.clientWidth > el.clientHeight &&
          Math.abs(box.width - innerWidth) < 2 &&
          Math.abs(box.height - innerHeight) < 2
        );
      }),
    );
  await page.goto(server.resolvedUrls.local[0]);
  for (const name of [
    "Get started",
    "Continue",
    "Choose a camera",
    "Choose film",
    "Review roll",
    "Load film",
  ]) {
    if (name === "Choose film")
      await page.getByText("Olympus mju-II", { exact: true }).click();
    await tap(name);
  }

  await button("Open back on body").waitFor();
  await landscape();
  for (const action of [
    "Open back on body",
    "Insert cartridge",
    "Align leader",
    "Close back",
  ])
    await tap(action);
  await button("Open cover").waitFor();
  await shot("olympus-closed");
  const box = await page
    .getByRole("img", { name: "Olympus mju-II · Closed" })
    .boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height * 0.7);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height * 0.3, {
    steps: 4,
  });
  await page.mouse.up();
  await button("Timer on body").waitFor();
  await shot("olympus-rear");
  assert.equal(await page.evaluate(() => window.requests), 0);
  const client = await page.context().newCDPSession(page);
  const touchPoints = [];
  for (const name of ["Flash on body", "Timer on body"]) {
    const b = await button(name).boundingBox();
    touchPoints.push({ x: b.x + b.width / 2, y: b.y + b.height / 2 });
    await client.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints,
    });
  }
  await client.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  await wait("Simulated Spot");
  await wait("Timer · off");
  await page.evaluate(() => (window.deny = true));
  await tap("Viewfinder");
  await wait("Camera access blocked");
  await page.evaluate(() => (window.deny = false));
  await tap("Start camera");
  await button("Take photo").waitFor();
  await shot("olympus-finder");
  await tap("Timer · off");
  await wait("Timer · 12s");
  await tap("Take photo");
  await page.getByRole("button", { name: /Cancel timer/ }).tap();
  await wait("0 / 36 saved");
  await tap("Take photo");
  await page
    .getByRole("heading", { name: "Frame 2" })
    .waitFor({ timeout: 18000 });
  await wait("Timer · off");
  await page.evaluate(
    () =>
      (window.track = document
        .querySelector("video")
        .srcObject.getVideoTracks()[0]),
  );
  await tap("Close cover");
  await button("Open cover").waitFor();
  assert.equal(await page.evaluate(() => window.track.readyState), "ended");
  await tap("Open cover");
  await tap("Open back");
  await tap("Open anyway");
  await wait("Back open");
  await page.reload();
  await tap("Close back");
  await tap("Open back");
  await wait("Back open");
  await tap("Close back");
  await tap("Open cover");
  await tap("Viewfinder");
  await tap("Take photo");
  await wait("Frame 3");
  await tap("Camera body");
  await tap("Finish early");
  await tap("Confirm finish");
  await wait("Rewinding");
  await page.reload();
  await wait("Rewound");
  await tap("Open back");
  await tap("Remove cartridge");
  await tap("Develop roll");
  await tap("Open envelope");
  await tap("Frame 1");
  await tap("Info");
  await wait("Simulated spot");
  await wait("rolla-6");
  assert.deepEqual(errors, []);
  console.log(
    "Olympus loading, cover, multi-touch Spot, permission, timer, capture, recovery, rewind and development passed",
  );
} finally {
  await browser?.close();
  await server.close();
}
