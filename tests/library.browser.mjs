import { unzipSync } from "fflate";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { createServer } from "vite";
import { chromium } from "playwright";
const server = await createServer({ server: { host: "127.0.0.1", port: 0 } });
let browser;
try {
  await server.listen();
  browser = await chromium.launch({ channel: "chrome" });
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(server.resolvedUrls.local[0]);
  const report = await page.evaluate(async () => {
    const { Rolls } = await import("/src/application/rolls.ts");
    const { newRoll } = await import("/src/domain/roll.ts");
    const { service } = await Rolls.open();
    const { db } = service;
    const { prepare } = await import("/src/application/export.ts");
    const { renderFrame } = await import("/src/rendering/index.ts");
    const { checksum } = await import("/src/persistence/originals.ts");
    const { thumbnail } = await import("/src/application/library.ts");
    const time = new Date(2026, 11, 23, 7, 15).getTime();
    const roll = {
      ...newRoll("sample", 1, "kodak-m35", "gold-200", time),
      status: "partially_developed",
      saved: 3,
      job: { startedAt: time, engine: "rolla-2", retries: 1, failed: [3] },
      developedAt: time + 86400000,
      revealedAt: time + 86401000,
    };
    await db.rolls.add(roll);
    const source = await (
      await fetch("/tests/rendering-fixtures/coffee.png")
    ).blob();
    for (const n of [1, 2, 3]) {
      const id = "source" + n;
      const frame = {
        operation: id,
        original: id,
        number: n,
        status: "captured",
        rollId: roll.id,
        width: 600,
        height: 400,
        orientation: "landscape",
        crop: { x: 0, y: 0, width: 600, height: 400 },
        device: { iso: 640 },
        simulation: {},
        capturedAt: time,
      };
      await db.frames.add(frame);
      await db.assets.add({
        id,
        size: source.size,
        checksum: await checksum(source),
        mime: source.type,
        store: "indexeddb",
        createdAt: time,
      });
      await db.blobs.add({ id, blob: source });
      if (n === 3) continue;
      const result = await renderFrame({ roll, frame, source });
      await db.prints.add({
        ...result,
        rollId: roll.id,
        number: n,
        createdAt: time,
        verified: true,
        imageDigest: await checksum(result.image),
        thumbnailDigest: await checksum(result.thumbnail),
      });
    }
    const key = [roll.id, 1];
    const before = await db.prints.get(key);
    await db.prints.update(key, { thumbnail: new Blob(["corrupt"]) });
    const repaired = await thumbnail(service, roll, 1);
    const controller = new AbortController();
    const copies = () =>
      prepare(
        service,
        roll,
        [2, 1],
        { date: "capture", maxBytes: 1024 * 1024 },
        controller.signal,
        () => {},
      );
    const output = await copies();
    const repeat = await copies();
    controller.abort();
    let aborted = false;
    try {
      await copies();
    } catch {
      aborted = true;
    }
    const picture = await createImageBitmap(output[0]);
    const text = await output[0].slice(0, 255).text();
    const stored = await db.prints.get(key);
    const ok = [
      picture.width,
      picture.height,
      text.includes("Rolla simulation"),
      !text.includes("GPS"),
      (await checksum(stored.image)) === before.imageDigest,
      (await checksum(output[0])) === (await checksum(repeat[0])),
      repaired.type,
      aborted,
    ];
    picture.close();
    db.close();
    return ok;
  });
  assert.deepEqual(report, [
    600,
    400,
    true,
    true,
    true,
    true,
    "image/jpeg",
    true,
  ]);
  await page.reload();
  const tap = (name) => page.getByRole("button", { name, exact: true }).tap();
  const wait = (text) =>
    page.getByText(text, { exact: false }).first().waitFor();
  async function download(pattern) {
    const waiting = page.waitForEvent("download");
    await page.getByRole("button", { name: pattern }).tap();
    const download = await waiting;
    return readFile(await download.path());
  }
  await wait("Contact sheet");
  await page.evaluate(() => {
    window.marks = [];
    const write = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (
      text,
      x,
      y,
      ...rest
    ) {
      window.marks.push([text, x, y]);
      write.call(this, text, x, y, ...rest);
    };
  });
  // Check actual JPEG pixels in both orientations on light and dark paper.
  const corners = await page.evaluate(async () => {
    const { jpegCopy } = await import("/src/platform/copies.ts");
    const results = [];
    for (const [w, h, background] of [
      [600, 400, "white"],
      [400, 600, "black"],
    ]) {
      const canvas = new OffscreenCanvas(w, h);
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = background;
      ctx.fillRect(0, 0, w, h);
      const jpeg = await jpegCopy(
        await canvas.convertToBlob(),
        "developed",
        new Date(2026, 11, 25, 14, 35).getTime(),
      );
      const image = await createImageBitmap(jpeg);
      ctx.drawImage(image, 0, 0);
      image.close();
      const pixels = ctx.getImageData(0, h - 30, w, 30).data;
      let orange = 0,
        contrast = 0;
      for (let i = 0; i < pixels.length; i += 4) {
        const x = (i / 4) % w;
        if (x < w / 2 && pixels[i] - pixels[i + 2] > 55) orange++;
        if (
          x > w * 0.65 &&
          (background === "white" ? pixels[i] < 180 : pixels[i] > 160)
        )
          contrast++;
      }
      results.push([orange, contrast]);
    }
    window.marks = [];
    return results;
  });
  for (const [stamp, mark] of corners)
    assert.ok(stamp > 100 && mark > 50, JSON.stringify(corners));
  await tap("Export roll");
  await tap("Prepare ZIP");
  const zip = unzipSync(await download(/Save .*part01.zip/));
  assert.deepEqual(Object.keys(zip), [
    "Rolla_20261223_R001_F01.jpg",
    "Rolla_20261223_R001_F02.jpg",
  ]);
  const marks = await page.evaluate(() => window.marks);
  assert.ok(
    marks.length === 2 &&
      marks.every(
        ([text, x, y]) => text === "Shot on Rolla" && x > 550 && y > 350,
      ),
  );
  await tap("← Cancel");
  await tap("Select");
  await tap("Frame 2");
  await tap("Export selected");
  const jpeg = await download(/Save .*F02.jpg/);
  assert.ok(jpeg.includes("Rolla simulation") && jpeg.includes("2026:12:23"));
  assert.deepEqual(jpeg, Buffer.from(zip["Rolla_20261223_R001_F02.jpg"]));
  await tap("← Cancel");
  await tap("Done");
  await tap("Frame 1");
  await page.locator("img").waitFor();
  await tap("Zoom");
  await tap("Fit");
  await tap("Info");
  await wait("Sensor ISO 640");
  await tap("Close info");
  await page.evaluate(() => {
    Object.defineProperty(navigator, "canShare", { value: () => true });
    Object.defineProperty(navigator, "share", {
      value: async ({ files }) => {
        window.sharedNames = files.map((file) => file.name);
        throw new DOMException("User canceled", "AbortError");
      },
    });
  });
  await tap("Export");
  await tap("Share photos");
  assert.deepEqual(await page.evaluate(() => window.sharedNames), [
    "Rolla_20261223_R001_F01.jpg",
  ]);
  await tap("← Cancel");
  await page.locator("img").waitFor();
  await tap("← Sheet");
  await tap("Select");
  await tap("Frame 1");
  await tap("Delete selected");
  await tap("← Cancel");
  await tap("Delete selected");
  await tap("Delete permanently");
  await wait("Selected photos deleted");
  assert.equal(
    await page.getByRole("button", { name: "Frame 1", exact: true }).count(),
    0,
  );
  await tap("Manage originals");
  await wait("Permanently remove");
  await tap("← Cancel");
  await tap("Manage originals");
  await tap("Remove originals permanently");
  await wait("Originals removed");
  await page.reload();
  await tap("Frame 2");
  await page.locator("img").waitFor();
  await tap("← Sheet");
  await tap("← Archive");
  await page.locator("img").first().waitFor();
  await page.evaluate(
    () =>
      Object.defineProperty(navigator.storage, "estimate", {
        value: async () => ({ usage: 950000000, quota: 1000000000 }),
      }).estimate !== undefined,
  );
  await tap("Settings");
  await wait("Low storage");
  await wait("Estimated free");
  await tap("← Back");
  await page.getByRole("button", { name: /Open sheet/ }).tap();
  await tap("Delete roll");
  await tap("Delete permanently");
  await wait("No developed rolls yet");
  await page.reload();
  await wait("No developed rolls yet");
  await tap("Settings");
  await page.evaluate(() => {
    window.marks = [];
    const write = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (...args) {
      window.marks.push(args[0]);
      write.apply(this, args);
    };
  });
  await page.getByRole("button", { name: /Prepare recovery/ }).tap();
  const recovery = await download(/Save recovery JPEG/);
  assert.deepEqual(await page.evaluate(() => window.marks), []);
  assert.equal(recovery[0], 255);
  assert.equal(recovery[1], 216);
  assert.ok(
    !recovery.includes("Exif") && !recovery.includes("Rolla simulation"),
  );
  assert.deepEqual(
    await page.evaluate(async () => {
      const { Rolls } = await import("/src/application/rolls.ts");
      const { service } = await Rolls.open();
      const summary = [
        await service.db.prints.count(),
        await service.db.blobs.toCollection().primaryKeys(),
        (await service.latest()).deletedNumbers,
        (await service.start("kodak-m35", "gold-200")).number,
      ];
      service.db.close();
      return summary;
    }),
    [0, ["source3"], [1, 2], 2],
  );
  assert.deepEqual(errors, []);
  console.log(
    "Archive, original cleanup, print integrity, thumbnail repair, JPEG metadata and cancellation passed",
  );
} finally {
  await browser?.close();
  await server.close();
}
