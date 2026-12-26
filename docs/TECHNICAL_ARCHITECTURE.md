# Rolla technical architecture

## Approved mobile web stack

Compatibility trials precede final version selection. Introduce dependencies only when the phase needs them.

| Layer | Selection |
|---|---|
| UI and build | React, strict TypeScript, Vite, npm, React Router, Tailwind CSS and CSS Modules |
| Interaction | Pointer Events, CSS and Web Animations API, layered assets from hybrid 2D/3D production |
| State | Zustand for transient UI, explicit TypeScript domain transitions, persisted records authoritative |
| Camera | MediaDevices, Image Capture API and Canvas frame fallback |
| Storage | IndexedDB via Dexie.js, OPFS for assets with IndexedDB Blob fallback |
| Rendering | WebGL2 with Canvas fallback, Web Workers where viable |
| Offline | Service worker via Vite PWA plugin and Cache API |
| Export | Browser share and download, fflate or equivalent for ZIP |
| Checks | Vitest, React Testing Library, Playwright, ESLint, Prettier, type check and production build |
| Delivery | HTTPS static hosting. No native package, account or application backend |

## Module boundaries

Create paths incrementally under src/.

- app/ owns bootstrap, providers and routing. features/ owns onboarding, selection, rolls, darkroom, reveal, library, detail, storage and settings. Keep separate camera-experience/kodak-m35/, fujica-m1/ and olympus-mju-ii/ compositions. shared/ provides reusable utilities and accessible components. assets/ holds cleared resources.
- domain/ owns camera, film, roll, frame, exposure, development and export rules. profiles/ stores versioned camera and film data. Pure logic must run without React, database or device access.
- application/ coordinates capture, sessions, rolls, development, recovery and export. UI issues commands and reads state. No direct storage mutations from screens.
- platform/ owns camera, permissions, orientation, storage, sharing, lifecycle and offline browser APIs. persistence/ owns database, repositories, migrations, file assets and reconciliation. Follow [data invariants](DATA_MODEL.md).
- rendering/ separates normalization, optics, exposure, light-leak, film-response, grain, development, encoding and workers. Follow [rendering contract](RENDERING_ENGINE.md).
- tests/ groups unit, integration, rendering, fixtures and end-to-end checks. See [test plan](TESTING_STRATEGY.md).

## Capture and lifecycle

Request access only on capture activation over HTTPS. Prefer a reliably identified main rear 1× camera, else default rear. Inspect supported constraints, request settings and verify actual behavior. Keep reference facts, device capability and software approximation independent. Unknown reference fields disable controls. Report native, simulated, limited or unsupported behavior honestly.

Use [takePhoto](https://developer.mozilla.org/en-US/docs/Web/API/ImageCapture/takePhoto) when reliable. Disclose lower quality with the Canvas fallback. Check real output dimensions, orientation and framing. Distinguish [continuous torch from photographic flash](https://www.w3.org/TR/image-capture/). Never request location. Release tracks on cover close, exit or interruption as appropriate. Recheck permissions and resume from committed state. Background execution is not guaranteed.

Estimate headroom for source, temporary buffers and outputs. Handle write failures even after successful estimates. Serialize conflicting operations across tabs and enforce database uniqueness. No image or sensitive metadata uploads, secrets in client code or remote runtime dependencies for core use.

Cache the app shell, required profile versions, workers and approved assets. Verify offline readiness before promising it. Coordinate updates with pending work, schema migrations and pinned profiles. Do not clear user data on cache refresh. Test offline deep links and interrupted upgrades.

## Hosting — Railway Websites static delivery

[Railway Websites](https://docs.railway.com/websites) is selected without Docker. For static Vite delivery use the production build output (normally dist) with no server start command. Verify SPA route fallback, HTTPS, worker scope, asset paths, update caching and offline reload. [Railway CLI](https://docs.railway.com/cli/deploying) allows deployment from a local directory without GitHub. Review upload scope first. Deployment requires separate approval.

Keep a stable production origin. A new scheme, hostname or port has separate browser storage. Warn before changing domains and export from the old origin first. Hosting serves app assets only.

## Fase 12 — mekanisme offline

Build produksi memakai vite-plugin-pwa dengan injectManifest untuk membuat /sw.js. Daftar cache mencakup index.html, manifest.webmanifest, ikon, gambar pembuka, potongan aplikasi, profil yang dibundel, worker rendering dan gambar statis. Setiap berkas diberi nilai integritas SHA-256 saat build. Cache API menyimpan versi terpisah berdasarkan manifest. Instalasi gagal jika unduhan wajib tidak lengkap. Worker aktif tetap melayani versi lama selama versi baru menunggu. Aktivasi normal browser berlaku tanpa skipWaiting atau reload paksa.

Navigasi ke halaman utama, /install dan rute review atau diagnostik menggunakan index.html lokal. Permintaan lain hanya cocok bila URL sama persis dengan daftar berkas build. Settings meminta worker memeriksa isi cache dan mencoba memulihkan berkas hilang. Hanya cache berawalan rolla-shell- milik versi lama yang dibersihkan saat aktivasi. IndexedDB dan OPFS menyimpan data pengguna secara terpisah. Penyimpanan lokal tetap bergantung pada origin dan kebijakan penghapusan browser.

Pada hosting statis gunakan root origin yang stabil, sajikan sw.js sebagai JavaScript, hindari penulisan ulang isi berkas setelah build dan uji jalur langsung sebelum rilis. Berkas film-review.html untuk tinjauan lokal tidak termasuk manifest.

## Pemasangan opsional

Web App Manifest statis di public/manifest.webmanifest ditautkan dari index.html dan diproses sebagai aset berintegritas oleh injectManifest. Pembuatan manifest kedua oleh plugin dinonaktifkan. Identitas, cakupan dan URL awal menggunakan root. Mode standalone tidak mengunci orientasi seluruh aplikasi. Modul kamera tetap mengelola landscape.

Chrome dapat menggunakan warna latar dan ikon manifest ketika membuka aplikasi. iPhone menggunakan apple-touch-icon dan tautan apple-touch-startup-image yang dibuat dari scripts/launch-sizes.json. Saat HTML mulai ditampilkan, monogram yang sama terlihat hingga inisialisasi selesai tanpa jeda buatan. Ikon dan gambar pembuka adalah gambar lokal dari jalur vektor asli di scripts/pwa-icons.mjs.

Penyimpanan Safari dan aplikasi Home Screen dapat terpisah. Jangan menganggap cache, izin kamera, roll atau arsip ikut berpindah. Lihat [catatan WebKit](https://webkit.org/blog/14787/webkit-features-in-safari-17-2/).
