import assert from "node:assert/strict";
import { createServer } from "vite";
import { chromium } from "playwright";
const server = await createServer({ server: { host: "127.0.0.1", port: 0 } });
let browser;
try {
  await server.listen();
  browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  const root = server.resolvedUrls.local[0];
  async function setup(missing, film = "gold-200") {
    const page = await browser.newPage({
      isMobile: true,
      hasTouch: true,
      viewport: { width: 390, height: 844 },
    });
    page.setDefaultTimeout(10000);
    page.on("pageerror", (e) => console.log(e.message));
    await page.goto(root);
    await page.evaluate(
      async ({ missing, film }) => {
        const { Rolls } = await import("/src/application/rolls.ts");
        const { newRoll } = await import("/src/domain/roll.ts");
        const { service } = await Rolls.open();
        const roll = {
          ...newRoll("test", 1, "kodak-m35", film, Date.now()),
          status: "closed",
          saved: 2,
        };
        roll.session.transport = "removed";
        const blob = await (
          await fetch("/tests/rendering-fixtures/coffee.png")
        ).blob();
        const { checksum } = await import("/src/persistence/originals.ts");
        const digest = await checksum(blob);
        for (let n = 1; n <= 2; n++) {
          const id = "photo" + n;
          await service.db.frames.add({
            operation: id,
            original: id,
            number: n,
            status: "captured",
            rollId: roll.id,
            width: 600,
            height: 400,
            orientation: "landscape",
            crop: { x: 0, y: 0, width: 600, height: 400 },
            device: {},
            simulation: {},
            capturedAt: Date.now(),
          });
          await service.db.assets.add({
            id,
            size: blob.size,
            checksum: digest,
            mime: blob.type,
            store: "indexeddb",
            createdAt: Date.now(),
          });
          if (n > missing) await service.db.blobs.add({ id, blob });
        }
        await service.db.rolls.add(roll);
        service.db.close();
      },
      { missing, film },
    );
    await page.reload();
    const wait = (text) =>
      page.getByText(text, { exact: false }).first().waitFor();
    const tap = (name) =>
      page.getByRole("button", { name, exact: true }).last().tap();
    const shot = async (name) => {
      if (process.env.ROLLA_SHOTS)
        await page.screenshot({
          path: process.env.ROLLA_SHOTS + "/" + name + ".png",
          fullPage: true,
        });
    };
    await wait("Film removed");
    return { page, wait, tap, shot };
  }
  const { page, wait, tap, shot } = await setup(0);
  await shot("handover");
  const drag = await page.getByText("35 mm · 36").boundingBox();
  const slot = await page
    .getByText("Film intake", { exact: false })
    .boundingBox();
  await page.mouse.move(drag.x + 20, drag.y + 3);
  await page.mouse.down();
  await page.mouse.move(slot.x + 30, slot.y + 30, { steps: 5 });
  const started = Date.now();
  await page.mouse.up();
  await wait("verified");
  await shot("darkroom");
  await page.reload();
  await wait("2 / 2 verified");
  assert.equal(await page.locator("img").count(), 0);
  await page.getByText("Ready for pickup").waitFor({ timeout: 10000 });
  const elapsed = Date.now() - started;
  assert.ok(elapsed >= 2000 && elapsed < 10000);
  const partial = await setup(1, "hp5-plus-400");
  await partial.wait("HP5 Plus 400");
  await partial.tap("Develop roll");
  await partial.wait("Needs attention");
  await partial.tap("Check browser storage");
  await partial.wait("Clearing site data deletes local rolls");
  await partial.tap("Retry failed frames");
  await partial.wait("Finish with 1");
  assert.equal(await partial.page.locator("img").count(), 0);
  const failed = await setup(2);
  await failed.tap("Develop roll");
  await failed.wait("Needs attention");
  await failed.tap("Retry failed frames");
  await failed.wait("0 of 2 verified");
  assert.equal(await failed.page.getByText(/Finish with/).count(), 0);
  await failed.page.close();
  await page.reload();
  await wait("Ready for pickup");
  await shot("envelope");
  assert.equal(await page.locator("img").count(), 0);
  await tap("Open envelope");
  await wait("Contact sheet");
  await page.locator("img").first().waitFor();
  await page.reload();
  await wait("Contact sheet");
  await page.locator("img").first().waitFor();
  assert.equal(await page.locator("img").count(), 2);
  await tap("Select");
  await tap("Frame 1");
  await wait("1 selected");
  await shot("sheet");
  await tap("Done");
  await tap("Frame 1");
  await page.locator("img").waitFor();
  await tap("Next photo");
  await tap("Info");
  await wait("Sensor ISO");
  await tap("Close info");
  await tap("← Sheet");
  await tap("← Archive");
  await wait("Film archive");
  await page.locator("img").first().waitFor();
  await shot("archive");
  await tap("Settings");
  await wait("Estimated free");
  await tap("← Back");
  await page.getByRole("button", { name: /Open sheet/ }).tap();
  await tap("New roll");
  await wait("Choose a camera");
  await tap("Choose film");
  assert.equal(await page.getByRole("radio", { disabled: true }).count(), 0);
  await page.getByText("Fujicolor C200", { exact: true }).click();
  await tap("Review roll");
  await tap("Load film");
  await wait("Roll 002 · 0 / 36 saved");
  await wait("Fujicolor C200");
  await page.reload();
  await wait("Roll 002 · 0 / 36 saved");
  await wait("Fujicolor C200");
  await partial.page
    .getByRole("button", { name: /Finish with/ })
    .click({ timeout: 35000 });
  await partial.tap("Confirm partial roll");
  await partial.tap("Open envelope");
  await partial.wait("Unavailable");
  const surviving = await partial.page.evaluate(async () => {
    const { RollDatabase } = await import("/src/persistence/database.ts");
    const db = new RollDatabase();
    const item = await db.prints.get(["test", 2]);
    db.close();
    return item.provenance.printLeak;
  });
  assert.equal(surviving.frame, 2);
  assert.equal(await partial.page.locator("img").count(), 1);
  assert.ok(
    await partial.page
      .getByRole("button", { name: "Frame 1 unavailable" })
      .isDisabled(),
  );
  console.log(
    "Lab passed",
    elapsed,
    "ms to envelope, reload, first reveal, partial and total failure",
  );
} finally {
  await browser?.close();
  await server.close();
}
