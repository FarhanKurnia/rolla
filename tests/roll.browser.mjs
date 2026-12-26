import assert from "node:assert/strict";
import { createServer } from "vite";
import { chromium } from "playwright";

const server = await createServer({
  optimizeDeps: { include: ["dexie"] },
  server: { host: "127.0.0.1", port: 0 },
});
let browser;
try {
  await server.listen();
  browser = await chromium.launch({ channel: "chrome" });
  const context = await browser.newContext();
  const page = await context.newPage();
  const second = await context.newPage();
  async function connect(tab) {
    await tab.goto(server.resolvedUrls.local[0]);
    await tab.evaluate(async () => {
      const { Rolls } = await import("/src/application/rolls.ts");
      window.service = (await Rolls.open()).service;
      const canvas = document.createElement("canvas");
      canvas.width = 300;
      canvas.height = 200;
      const blob = await new Promise((resolve) =>
        canvas.toBlob(resolve, "image/jpeg"),
      );
      window.sample = {
        blob,
        width: 300,
        height: 200,
        capturedAt: Date.now(),
        orientation: "landscape",
        crop: { x: 0, y: 0, width: 300, height: 200 },
        device: {},
        simulation: {},
      };
    });
  }
  await connect(page);
  await connect(second);
  const created = await Promise.all(
    [page, second].map((tab) =>
      tab.evaluate(async () => {
        try {
          await window.service.start("kodak-m35", "gold-200");
          return true;
        } catch {
          return false;
        }
      }),
    ),
  );
  assert.equal(created.filter(Boolean).length, 1);
  const snapshot = await page.evaluate(async () => {
    const { preparation } = await import("/src/domain/roll.ts");
    let roll = await window.service.active();
    for (const part of preparation)
      roll = await window.service.change(roll, { type: "prepare", part });
    return roll;
  });
  const race = await Promise.all(
    [page, second].map((tab) =>
      tab.evaluate(async (roll) => {
        try {
          return await window.service.save(
            roll,
            crypto.randomUUID(),
            window.sample,
          );
        } catch {
          return null;
        }
      }, snapshot),
    ),
  );
  assert.equal(race.filter(Boolean).length, 1);
  await connect(page);
  const result = await page.evaluate(async (operation) => {
    const service = window.service;
    const original = await service.readOriginal(operation);
    const image = await createImageBitmap(original);
    const dimensions = [image.width, image.height];
    image.close();
    const storage = (await service.db.assets.toCollection().first()).store;
    let roll = await service.active();
    const transport = roll.session.transport;
    for (let n = 2; n <= 36; n++) {
      roll = await service.change(roll, { type: "advance" });
      await service.save(roll, crypto.randomUUID(), window.sample);
      roll = await service.active();
    }
    let blocked = false;
    try {
      await service.save(roll, crypto.randomUUID(), window.sample);
    } catch {
      blocked = true;
    }
    return {
      dimensions,
      storage,
      transport,
      blocked,
      saved: roll.saved,
      status: roll.status,
      frames: await service.db.frames.count(),
      pending: await service.db.pending.count(),
    };
  }, race.find(Boolean).operation);
  assert.deepEqual(result, {
    dimensions: [300, 200],
    storage: "opfs",
    transport: "manual",
    blocked: true,
    saved: 36,
    status: "full",
    frames: 36,
    pending: 0,
  });
  console.log("Chrome two-tab capture and OPFS reload:", result);
} finally {
  await browser?.close();
  await server.close();
}
