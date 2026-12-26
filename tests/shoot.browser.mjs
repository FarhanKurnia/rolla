import assert from "node:assert/strict";
import { createServer } from "vite";
import { chromium } from "playwright";
const m1 = process.argv.includes("--m1");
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
    if (m1) name = "m1-" + name;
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
    if (m1 && name === "Choose film")
      await page.getByText("Fujica M1", { exact: true }).click();
    await tap(name);
  }
  await wait("Load film · 1/");
  await landscape();
  await shot("body");
  for (const [width, height] of [
    [320, 568],
    [568, 320],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    await landscape();
    const area = await button("Open back on body").boundingBox();
    assert.ok(
      area.width >= 44 &&
        area.height >= 44 &&
        area.x >= 0 &&
        area.y >= 0 &&
        area.x + area.width <= width &&
        area.y + area.height <= height,
    );
  }
  await tap("Open back on body");
  await tap("Lift crank");
  await tap("Insert cartridge");
  await button("Lower crank").waitFor();
  await page.reload();
  await wait("Load film · 4/");
  await tap("Lower crank");
  if (m1) {
    await tap("Thread leader");
    await tap("Check perforations");
  } else {
    await tap("Attach leader");
    await wait("Tighten film");
    await shot("load");
    await tap("Tighten film");
    await tap("Check alignment");
  }
  await tap("Close back");
  await button("Advance film on body").waitFor();
  const box = await button("Advance film on body").boundingBox();
  const x = box.x + 23,
    y = box.y + 23;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + 27, { steps: 5 });
  await page.mouse.up();
  await tap("Press shutter on body");
  if (m1) await tap("Wind to 1");
  else {
    await tap("Advance film");
    await tap("Press shutter");
  }
  await wait("Ready");
  assert.equal(await page.evaluate(() => window.requests), 0);
  await wait("0 / 36 saved");
  if (m1) {
    await tap("Top");
    await tap("Turn weather ring on body");
    await wait("Sun · simulated");
    await shot("m1top");
    await tap("Rear");
  }
  await page.evaluate(() => (window.deny = true));
  await tap("Viewfinder");
  await wait("Camera access blocked");
  await page.evaluate(() => (window.deny = false));
  await tap("Start camera");
  await button("Take photo").waitFor();
  await landscape();
  await shot("finder");
  await page.evaluate(() => window.dispatchEvent(new Event("pagehide")));
  await wait("Camera paused");
  assert.equal(await page.locator("video").evaluate((v) => v.srcObject), null);
  await page.setViewportSize({ width: 844, height: 390 });
  await tap("Start camera");
  await button("Take photo").waitFor();
  await landscape();
  await shot("landscape");
  await page.evaluate(async () => {
    const { Rolls } = await import("/src/application/rolls.ts");
    const save = Rolls.prototype.save;
    Rolls.prototype.save = async function () {
      Rolls.prototype.save = save;
      throw new DOMException("full", "QuotaExceededError");
    };
  });
  await tap("Take photo");
  await wait("Check free space");
  await wait("0 / 36 saved");
  await button("Take photo").waitFor();
  await button("Take photo").evaluate((b) => {
    b.click();
    b.click();
  });
  await wait("1 / 36 saved");
  await page.reload();
  await wait("Advance required");
  await tap("Open back");
  await tap("Cancel");
  await tap("Open back");
  await tap("Open anyway");
  await wait("Film exposed");
  await page.reload();
  await tap("Close back");
  await tap("Open back");
  await tap("Close back");
  await tap("Advance film");
  if (m1) {
    await wait("Sun · simulated");
    await tap("Turn weather ring");
    await wait("Cloud · simulated");
  }
  await tap("Viewfinder");
  await button("Take photo").waitFor();
  await tap("Camera body");
  await tap("Top");
  await tap("Take photo on body");
  await wait("2 / 36 saved");
  await tap("Finish early");
  await wait("34 unused frames");
  await tap("Cancel");
  await tap("Finish early");
  await tap("Confirm finish");
  await tap("Press rewind release");
  await button(m1 ? "Turn crank on body" : "Turn clockwise on body").waitFor();
  const knob = await button(
    m1 ? "Turn crank on body" : "Turn clockwise on body",
  ).boundingBox();
  const cx = knob.x + 23,
    cy = knob.y + 23;
  await page.mouse.move(cx, cy - 18);
  await page.mouse.down();
  for (let i = 1; i <= 6; i++)
    await page.mouse.move(
      cx + 18 * Math.sin(i * 0.3),
      cy - 18 * Math.cos(i * 0.3),
    );
  await page.mouse.up();
  await wait("25%");
  await page.reload();
  await wait("25%");
  for (const next of ["50%", "75%", m1 ? "Lift the knob" : "Film safely"]) {
    await tap(m1 ? "Turn crank" : "Turn clockwise");
    await wait(next);
  }
  await tap(m1 ? "Lift crank" : "Open back");
  await tap(m1 ? "Open back" : "Lift crank");
  await tap("Remove cartridge");
  await wait("Film removed");
  const result = await page.evaluate(async () => {
    const { Rolls } = await import("/src/application/rolls.ts");
    const { service } = await Rolls.open();
    const roll = await service.active();
    const frames = (await service.db.frames.toArray()).sort(
      (a, b) => a.number - b.number,
    );
    const original = await service.readOriginal(frames[0].operation);
    service.db.close();
    return [
      roll.status,
      roll.saved,
      roll.session.openings.length,
      frames.length,
      original.size > 0,
      frames[0].simulation.fNumber,
      frames.map((f) => f.simulation.weather ?? null),
    ];
  });
  assert.deepEqual(result, [
    "closed",
    2,
    2,
    2,
    true,
    m1 ? undefined : 10,
    m1 ? ["sun", "cloud"] : [null, null],
  ]);
  if (m1) {
    await tap("Develop roll");
    await tap("Open envelope");
    await tap("Frame 1");
    await tap("Info");
    await wait("Weather · sun");
    await wait("rolla-6");
    await tap("Close info");
    await tap("Next photo");
    await tap("Info");
    await wait("Weather · cloud");
  }
  assert.deepEqual(errors, []);
  console.log(
    (m1 ? "M1" : "M35") +
      " preparation, rotation, permission, capture, risky openings, rewind and removal passed",
  );
} finally {
  await browser?.close();
  await server.close();
}
