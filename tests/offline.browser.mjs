import { unzipSync } from "fflate";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { createHash } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import { extname } from "node:path";
import { chromium } from "playwright";

const full = process.argv.includes("--full");
const index = await readFile("dist/index.html", "utf8");
const worker = await readFile("dist/sw.js", "utf8");
const digest = (html) => createHash("sha256").update(html).digest("base64");
const assets = await readdir("dist/assets");
const graphics = await readdir("dist/pwa");
const files = [
  "index.html",
  "manifest.webmanifest",
  ...assets.map((file) => "assets/" + file),
  ...graphics.map((file) => "pwa/" + file),
];
const unexpected = [];
let release = 1,
  broken = true,
  failures = 0;
const server = createServer(async (req, res) => {
  const name = req.url === "/" ? "index.html" : req.url.slice(1);
  if (
    req.method !== "GET" ||
    !["sw.js", "favicon.ico", ...files].includes(name)
  )
    unexpected.push([req.method, name]);
  if (name === "favicon.ico") {
    res.writeHead(204).end();
    return;
  }
  if (broken && name.includes("worker-")) {
    failures++;
    res.writeHead(503).end();
    return;
  }
  const html =
    release === 1
      ? index
      : index.replace("<html ", '<html data-release="' + release + '" ');
  const type = {
    ".js": "text/javascript",
    ".css": "text/css",
    ".png": "image/png",
    ".html": "text/html",
    ".webmanifest": "application/manifest+json",
  }[extname(name)];
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Content-Type", type ?? "text/plain");
  if (name === "sw.js") res.end(worker.replace(digest(index), digest(html)));
  else if (name === "index.html") res.end(html);
  else if (files.includes(name)) res.end(await readFile("dist/" + name));
  else res.writeHead(404).end();
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const root = "http://127.0.0.1:" + server.address().port + "/";
let context;
try {
  // An empty path creates a temporary, non-incognito profile for installability.
  context = await chromium.launchPersistentContext("", {
    channel: "chrome",
    args: [
      "--use-fake-device-for-media-stream",
      "--use-fake-ui-for-media-stream",
    ],
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  context.setDefaultTimeout(10000);
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.message));
  context.on("request", (req) => {
    if (/^https?:/.test(req.url()) && !req.url().startsWith(root))
      unexpected.push(req.url());
  });
  const button = (name) => page.getByRole("button", { name, exact: true });
  const tap = async (...names) => {
    for (const name of names) await button(name).click();
  };
  const wait = (text) => page.getByText(text).first().waitFor();
  await page.goto(root);
  await tap(
    "Get started",
    "Continue",
    "Choose a camera",
    "Archive & settings",
    "Settings",
  );
  await wait("Offline files incomplete");
  assert.ok(failures > 0);
  failures = 0;
  broken = false;
  await tap("Refresh status");
  await wait("Ready offline");
  await wait("Browser · Running in a tab");
  await page.getByRole("link", { name: "Install Rolla" }).waitFor();
  const devtools = await context.newCDPSession(page);
  const report = await devtools.send("Page.getAppManifest");
  assert.equal(report.url, root + "manifest.webmanifest");
  assert.deepEqual(report.errors, []);
  const manifest = JSON.parse(report.data);
  assert.equal(manifest.id, "/");
  assert.equal(manifest.name, "Rolla");
  assert.equal(manifest.start_url, "/");
  assert.equal(manifest.scope, "/");
  assert.equal(manifest.display, "standalone");
  assert.ok(!manifest.orientation);
  const { installabilityErrors } = await devtools.send(
    "Page.getInstallabilityErrors",
  );
  assert.deepEqual(installabilityErrors, []);
  const launch = await page
    .locator("link[rel=apple-touch-startup-image]")
    .evaluateAll((items) => items.map((link) => link.getAttribute("href")));
  assert.deepEqual(
    launch.sort(),
    graphics
      .filter((name) => name.startsWith("launch-"))
      .map((name) => "/pwa/" + name)
      .sort(),
  );
  const apple = await page
    .locator("link[rel=apple-touch-icon]")
    .getAttribute("href");
  assert.equal(apple, "/pwa/rolla-180.png");
  for (const file of graphics) {
    const dimensions = file.match(/launch-(\d+)x(\d+)/);
    const icon = manifest.icons.find((item) => item.src === "/pwa/" + file);
    const size = icon
      ? Number(icon.sizes.split("x")[0])
      : file === "rolla-180.png"
        ? 180
        : 32;
    const png = await readFile("dist/pwa/" + file);
    assert.equal(
      png.readUInt32BE(16),
      dimensions ? Number(dimensions[1]) : size,
    );
    assert.equal(
      png.readUInt32BE(20),
      dimensions ? Number(dimensions[2]) : size,
    );
  }
  assert.ok(manifest.icons.some((icon) => icon.purpose === "maskable"));
  console.log(
    "Manifest, Chromium installability, icons and Apple launch sizes verified",
  );
  const cached = await page.evaluate(async () => {
    const cache = await caches.open(
      (await caches.keys()).find((key) => key.startsWith("rolla-shell-")),
    );
    const urls = (await cache.keys()).map((key) =>
      new URL(key.url).pathname.slice(1),
    );
    await cache.delete(urls.find((url) => url.includes("onboarding-")));
    return urls;
  });
  assert.deepEqual(cached.sort(), files.sort());
  await context.setOffline(true);
  await tap("Refresh status");
  await wait("Offline files incomplete");
  await context.setOffline(false);
  await tap("Refresh status");
  await wait("Ready offline");
  console.log("Verified offline inventory, incomplete cache and repair");
  await context.setOffline(true);
  const other = await context.newPage();
  await other.goto(root + "install");
  await other.getByRole("heading", { name: "Install Rolla" }).waitFor();
  await other.goto(root + "olympus-review");
  const offlineManifest = await other.evaluate(async () =>
    (await fetch("/manifest.webmanifest")).json(),
  );
  assert.deepEqual(offlineManifest, manifest);
  await other.getByRole("button", { name: "Front", exact: true }).waitFor();
  await page.reload();
  await page.getByText("Olympus mju-II", { exact: true }).click();
  await tap(
    "Choose film",
    "Review roll",
    "Load film",
    "Open back",
    "Insert cartridge",
    "Align leader",
    "Close back",
    "Open cover",
    "Viewfinder",
    "Take photo",
  );
  await wait("Frame 2");
  if (full) {
    for (let n = 2; n <= 36; n++) {
      await page
        .getByRole("heading", { name: "Frame " + n, exact: true })
        .waitFor();
      await tap("Take photo");
    }
    await wait("36 / 36 saved");
    console.log("All 36 frames saved offline");
  } else await tap("Camera body", "Finish early", "Confirm finish");
  await wait("Rewound");
  await tap("Open back", "Remove cartridge");
  const started = Date.now();
  await tap("Develop roll");
  await button("Open envelope").waitFor({ timeout: 180000 });
  if (full) assert.ok(Date.now() - started >= 36000);
  await tap("Open envelope");
  const leaks = await page.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const open = indexedDB.open("rolla-library");
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const db = open.result;
          const cursor = db
            .transaction("prints")
            .objectStore("prints")
            .openCursor();
          const hits = [];
          cursor.onerror = () => reject(cursor.error);
          cursor.onsuccess = () => {
            const row = cursor.result;
            if (!row) {
              db.close();
              resolve(hits);
              return;
            }
            const { number, provenance } = row.value;
            if (provenance.printLeak)
              hits.push({ number, ...provenance.printLeak });
            row.continue();
          };
        };
      }),
  );
  assert.ok(full ? leaks.length >= 2 && leaks.length <= 6 : leaks.length === 1);
  assert.ok(
    leaks.every((hit) => hit.frame === hit.number && hit.version === 1),
  );
  assert.ok(leaks.filter((hit) => hit.strong).length <= 1);
  console.log("Verified", leaks.length, "artistic light leaks");
  if (full) {
    console.log("36 frames to envelope in", Date.now() - started, "ms");
    await button("Frame 36").waitFor();
    await tap("Export roll");
    await button("Prepare ZIP").click({ timeout: 90000 });
    const parts = page.getByRole("button", { name: /Save .*part\d+\.zip/ });
    await parts.first().waitFor({ timeout: 60000 });
    const filenames = new Set();
    for (const part of await parts.all()) {
      const [file] = await Promise.all([
        page.waitForEvent("download", { timeout: 60000 }),
        part.click(),
      ]);
      const archive = await readFile(await file.path());
      assert.ok(archive.length <= 64 * 1024 * 1024);
      for (const [name, jpeg] of Object.entries(unzipSync(archive))) {
        assert.ok(!filenames.has(name));
        filenames.add(name);
        assert.ok(jpeg.length > 1000 && jpeg[0] === 255 && jpeg[1] === 216);
      }
    }
    assert.equal(filenames.size, 36);
    console.log("36 JPEG files in", await parts.count(), "offline ZIP part(s)");
    await tap("← Cancel");
  }
  await tap("Frame 1", "Export");
  const save = page.getByRole("button", { name: /Save .*jpg/ });
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    save.click(),
  ]);
  assert.ok((await readFile(await download.path())).length > 1000);
  console.log(
    "Offline deep link, reload, capture, development and JPEG export passed",
  );
  await context.setOffline(false);
  const update = () =>
    page.evaluate(async () => {
      const reg = await navigator.serviceWorker.ready;
      await reg.update();
      const next = reg.installing;
      if (next)
        await new Promise((resolve) => {
          const check = () => {
            if (["installed", "redundant"].includes(next.state)) resolve();
          };
          next.onstatechange = check;
          check();
        });
      return !!reg.waiting;
    });
  release = 2;
  broken = true;
  assert.equal(await update(), false);
  assert.ok(failures > 0);
  await context.setOffline(true);
  await page.reload();
  await button("Frame 1").waitFor();
  await context.setOffline(false);
  release = 3;
  broken = false;
  assert.equal(await update(), true);
  await tap("Settings");
  await wait("Close all Rolla tabs");
  await page.close();
  await other.reload();
  assert.equal(await other.locator("html").getAttribute("data-release"), null);
  await other.close();
  const latest = await context.newPage();
  await context.setOffline(true);
  await latest.goto(root);
  await latest.locator('html[data-release="3"]').waitFor();
  await latest.getByRole("button", { name: "Frame 1", exact: true }).click();
  await latest.locator("img").waitFor();
  assert.equal(
    await latest.evaluate(
      async () =>
        (await caches.keys()).filter((k) => k.startsWith("rolla-shell-"))
          .length,
    ),
    1,
  );
  assert.deepEqual(unexpected, []);
  assert.deepEqual(errors, []);
  console.log(
    "Interrupted update, two-tab activation, saved photo and request checks passed",
  );
} finally {
  await context?.close();
  server.close();
}
