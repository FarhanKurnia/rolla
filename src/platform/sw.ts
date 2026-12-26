/// <reference lib="webworker" />
export {};
declare const self: ServiceWorkerGlobalScope & {
  __WB_MANIFEST: { url: string; integrity: string }[];
};
const files = self.__WB_MANIFEST;
const resources = new Map(
  files.map((file) => [
    new URL(file.url, self.registration.scope).href,
    file.integrity,
  ]),
);
const entry = new URL("index.html", self.registration.scope).href;
const prefix = "rolla-shell-";
const version = crypto.subtle
  .digest("SHA-256", new TextEncoder().encode(JSON.stringify(files)))
  .then(
    (digest) =>
      prefix +
      Array.from(new Uint8Array(digest), (n) =>
        n.toString(16).padStart(2, "0"),
      ).join(""),
  );
const request = (url: string) =>
  new Request(url, { cache: "reload", integrity: resources.get(url)! });
async function populate() {
  const cache = await caches.open(await version);
  const stored = new Set((await cache.keys()).map((key) => key.url));
  const missing = [...resources.keys()].filter((url) => !stored.has(url));
  if (missing.length) await cache.addAll(missing.map(request));
  return (
    resources.has(entry) &&
    (
      await Promise.all([...resources.keys()].map((url) => cache.match(url)))
    ).every(Boolean)
  );
}
self.addEventListener("install", (event) => {
  // The browser keeps this worker waiting until all older clients have closed.
  event.waitUntil(
    populate().then((ready) => {
      if (!ready) throw Error("Incomplete app cache");
    }),
  );
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keep = await version;
      await self.clients.claim();
      await Promise.all(
        (await caches.keys())
          .filter((key) => key.startsWith(prefix) && key !== keep)
          .map((key) => caches.delete(key)),
      );
    })(),
  );
});
self.addEventListener("message", (event) => {
  const port = event.ports[0];
  if (!port || event.data !== "check-rolla-cache") return;
  event.waitUntil(
    populate().then(
      (ready) => port.postMessage(ready),
      () => port.postMessage(false),
    ),
  );
});
self.addEventListener("fetch", (event) => {
  const { request: req } = event;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  const app =
    req.mode === "navigate" &&
    /^\/(?:install|camera-test|m35-review|m1-review|olympus-review)?\/?$/.test(
      url.pathname,
    );
  const key = app ? entry : url.href;
  if (!resources.has(key)) return;
  event.respondWith(
    (async () => {
      try {
        const cache = await caches.open(await version);
        const hit = await cache.match(key);
        if (hit) return hit;
      } catch {
        /* Browsers can withdraw storage access while a page is open. */
      }
      return fetch(req);
    })(),
  );
});
