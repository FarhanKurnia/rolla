# Rolla testing strategy

Planned checks unless explicitly recorded below. Record device, OS, browser, build, profile and engine versions, input, observed result and recovery path. Report skipped or blocked checks separately. Use MacBook M1 for development, physical iPhone Safari first and physical Android browser before release. Browser emulation supplements device testing.

## Phase 2 local evidence

Playwright using desktop Chrome with a virtual camera at mobile viewport width returned a 3840 × 2160 Image Capture still. Verified Canvas capture, IndexedDB decode after reload, confirmed deletion, stream detachment on simulated pagehide, mocked denial, report download and generated JPEG signature. This does not measure a physical camera. No Safari or Android results yet.

On a trusted HTTPS test origin, record device and browser versions separately. Compare normal and forced video captures, rotate and repeat, confirm lens choice and reported focus/exposure/lighting capabilities, background and resume, reopen after browser restart, verify downloads and delete the sample. Hardware focus lock, flash and torch behavior require separate device validation. Do not infer them from reported ranges.

## Phase 3 local evidence

Vitest covers profile registry, lifecycle, mechanical readiness, elapsed time, retry and partial gates. Dexie tests use fake-indexeddb for transaction rollback, idempotency, schema migration and staged file recovery with test doubles. The Playwright roll test starts two Chrome tabs on a local origin, races creation and capture, reopens the page, decodes a synthetic JPEG from OPFS, advances to 36 and rejects the next capture. This does not validate phone storage quotas or full-resolution memory usage.

## Phase 4 local evidence

Desktop Chrome passed the setup flow at 320 × 568, 390 × 844 and 430 × 932. Checks cover onboarding, reload after disclosure, three cameras, six films, back navigation, saving, restoring and changing the same roll before capture, and horizontal overflow. The local HTTPS preview served both routes and all built assets. Physical Safari and touch accessibility checks remain pending.

The user reported that the Phase 4 experience matched expectations on iPhone. Browser version, hardware diagnostics and individual scenarios were not recorded.

## Phase 5 local evidence

Desktop Chrome at 320 × 568, 390 × 844 and 430 × 932 passed review navigation, selection of each marker, hiding and restoring markers, horizontal fit and non-overlapping button bounds of at least 44 × 44 CSS pixels. These checks cover review buttons only. The user authorized the next phase. Physical details still require comparison with the reference unit.

## Phase 6 local evidence

Vitest covers ordered M35 preparation, capture gating, cropping, unconfirmed device settings, light exposure before and after shooting and during rewind, safe removal and the existing persistence suite. Chrome with a virtual camera exercised landscape layout in portrait and landscape viewports, a wheel swipe, two dry cycles without camera access, denied access and retry, pagehide, simulated quota failure and retry, duplicate shutter protection, reload with advance due, first-warning cancellation, two risky openings, body and finder capture, early finish, clockwise gesture, persisted partial rewind, safe removal and original readback. The separate two-tab test reaches 36 with synthetic originals.

Physical checks pending on iPhone Safari and Android. Compare locked and unlocked orientation, rear lens, focus hold, flash or torch, still and fallback framing, app backgrounding, tab restoration and storage pressure. Use disposable test subjects. The current preview cannot develop a roll or free its slot after shooting.

The user reported testing Phase 6 on iPhone. Device details and individual hardware outcomes were not reported.

## Phase 7 local evidence

Vitest pins a versioned RGB patch snapshot and checks gray response, grain repeatability, shadow separation, crop limits, profile rejection and leak extent. The Chrome test builds the renderer separately and exercises real worker and Canvas paths with fixtures from [scikit-image v0.22.0](https://github.com/scikit-image/scikit-image/tree/v0.22.0/skimage/data). The [dataset documentation](https://scikit-image.org/docs/stable/api/skimage.data.html) identifies astronaut.png as NASA public domain, coffee.png as Rachel Michetti CC0 and rocket.jpg as SpaceX public domain. Retrieved 2026-12-25. Fixtures stay under tests/rendering-fixtures and are excluded from the app. They test processing, not the authenticity of a film look.

Check identical JPEG bytes for repeated runs and Canvas versus WebGL2 in the same Chrome environment, unchanged original digest, JPEG and thumbnail sizes, clipping and context loss on the second strip. A synthetic 4500 × 3000 gradient exercises the 12 MP ceiling. Cross-browser encoding, peak memory, real mobile performance and visual calibration remain open. No private roll or review route is used.

## Phase 8 local evidence

Vitest checks restart after one committed print, retry after a damaged checkpoint, retention of originals, rejection of unsupported profile versions, reveal and elapsed-time gates. Chrome uses isolated sample rolls for drag handover, two seconds for two photos across reload, no image elements before opening, sealed envelope restoration, direct sheet after reveal, frame selection, new-roll film selection, total failure and confirmed partial completion with original numbering. The existing camera test reaches handover after manual rewind. Physical iPhone timing, image quality, interrupted Safari sessions, actual quota exhaustion and a full 36-photo development run remain unverified.

## Phase 9 local evidence

Chrome tests use a separate local origin and synthetic rolls. Exercise full-size viewing, zoom, info, settings, selection, archive return, confirmation cancellation, original cleanup, thumbnail repair and JPEG copy integrity. Vitest covers EXIF layout, bounded ZIP splitting, cancellation, historical frame numbering and cleanup recovery. Chrome downloaded a two-photo ZIP and a selected JPEG, compared their bytes, checked watermark placement, canceled deletion before confirming it, and verified that deleting the last developed photo retained a failed source for recovery. The hidden roll number was not reused. Verify native sharing, Photos metadata compatibility, actual device quota behavior and memory under a full 36-frame export on physical devices.

## Phase 10 comparison

After a local build, run `ROLLA_REVIEW=1 node tests/films.browser.mjs` to generate a standalone dist/film-review.html for local HTTPS review. The next clean build removes it. Keep it out of releases. The same shuffled letters identify each stock across three scenes. Record blind impressions before expanding the key. The Chrome comparison checks distinct JPEGs and matching rendering paths. The versioned RGB patch snapshot covers neutral tones, skin, foliage and sky. Real scans, human distinction, varied outdoor scenes and physical iPhone results are pending.

## Phase 11 M1 body study

`tests/m1.browser.mjs` checks /m1-review in Chrome at 320 × 568, 390 × 844, 430 × 932 and 844 × 390. Verify all five views, 16 non-overlapping marker targets across those views, minimum size 44 CSS pixels, detail changes, hiding markers and return navigation. Physical iPhone visual review pending.

## M1 interactive checks

Run `node tests/shoot.browser.mjs --m1` with Chrome's virtual camera. Check loading and reload, no camera request during dry preparation, gesture controls, permission failure, pause and resume, storage failure, duplicate presses, warning once per roll, winding, interruption during rewind, removal, development and per-frame weather in Info. Use `tests/films.browser.mjs` to exercise both bodies against six stocks on three fixtures. Unit tests cover a full M1 roll and device focus policy. Verify physical iPhone operation and artistic brightness before accepting the simulation.

## Phase 11 Olympus visual review

Run `node tests/m1.browser.mjs --olympus` for the shared body review checks. Verify all six angles, 14 markers, minimum 44 CSS pixel buttons, return navigation and both cover gestures at 320 × 568, 390 × 844, 430 × 932 and 844 × 390. Check final lens visibility and cover position after motion. Physical Safari review remains open.

## Automated coverage

Check capture stamp formatting with zero-padded dates and 24-hour times. Decode exported JPEGs in Chrome and check both corners for the orange digital stamp and contrasting watermark on light landscape and dark portrait images.

`tests/grain.browser.mjs` develops and exports a flat gray chart at 1.5, 6 and approximately 12 MP. At 390 px wide, the initial Chrome run measured a 6 MP adjacent-pixel RMS difference in green of 0.71 for Gold v1 and 4.11 for v2 (8-bit). This checks texture retention. Judge the appearance separately on iPhone with skin, sky and shadow detail.

| Layer | Cases and expected outcomes |
|---|---|
| Vitest domain | Validate allowed and forbidden [transitions](DATA_MODEL.md), one unfinished roll, lock after first save, 0/1/35/36 persisted frames, reject 37, no count on failure, no reuse after deletion |
| React Testing Library | Check names, keyboard and touch alternatives, no color-only signals, hidden captures, counter vs saved count, reduced motion, denied permission, camera busy, empty and retry states |
| Persistence integration | Inject failure before and after file finalization and metadata commit. Reopen and reconcile without duplicates. Test OPFS and Blob fallback, concurrent tabs, migration, low quota, removal and thumbnail repair |
| Development integration | Fixed clock just before and at the deadlines for 1, 2 and 36 photos, early and late completion, background return, interrupted frame, corrupt source, deterministic retry, explicit partial acceptance and preserved failed sources. No reveal or new roll before gates |
| Playwright flows | Onboarding without permission prompt, activation denial and retry, capture through export, reload at each mechanical step, direct routes, offline reload, interrupted cache update |
| Export integration | Verify JPEG orientation, sRGB, dimensions, dates, frame numbers, ZIP contents, selected metadata without location, exactly one lower-right mark on copies only, canceled or failed share leaves assets intact |

## Physical and visual validation

- Compare body proportions and control positions against [references](CAMERA_REFERENCE_LIBRARY.md). Check M35 preparation without capture, advance debt, first-risk warning and rewind, verified M1 controls only, Olympus cover reset, touch/release, timer, metering and auto rewind.
- Test rear selection, actual photo and stream fallback dimensions, crop, rotation lock, permission revocation, no flash, torch-only, unsupported focus lock, backgrounding and storage exhaustion. Verify labels match real behavior.
- Use licensed neutral gray, color chart, daylight portrait, varied skin tones, foliage, sky, golden hour, tungsten, mixed light, night, backlight, high-contrast architecture and fine texture. Compare all 18 combinations. Blind-test distinct stocks including monochrome tonal separation. Repeat identical jobs with stable seeds, compare versioned references and verify old outputs after upgrades.
- Test full rolls on constrained devices. Track FPS, shutter feedback latency, save time, peak memory, processing time, cache readiness and quota. Initial proposals are 30 FPS where supported, feedback under 100 ms, save under 2 s and 36-frame processing within 90 s on the reference device. Establish thresholds after measurements. The minimum delay is one second per saved photo.
- Check no photo or sensitive metadata leaves the browser during core use. Test offline after warm-up and explain irreversible loss after site data removal. Review privacy, asset rights and product names before public release.

For coding phases run relevant automated checks, lint, strict type checks and production build. For documentation changes validate local links, ID continuity, decision consistency and phase boundaries.

## Fase 11 — Olympus interaktif

Jalankan `node tests/olympus.browser.mjs` untuk alur muat, geser penutup, Spot dua jari, izin ditolak, timer 12 detik dan pembatalan, penghentian kamera, pemulihan pintu dan rewind, cuci serta Info. `tests/films.browser.mjs` merender 18 kombinasi pada tiga adegan. Uji unit mencakup batas 36, pemulihan motor, DX dan koreksi Spot.

Pada Safari fisik, periksa layar terkunci tegak, sampel Spot saat mengubah komposisi, kemampuan cahaya aktual, kualitas hasil dan pembatalan timer saat berpindah aplikasi. Ulangi pengujian dengan roll penuh. Hasil Chrome simulasi tidak membuktikan dukungan perangkat.

## Fase 12 — kesiapan rilis lokal

Uji dengan `npm run build`, lalu `npm run test:offline` di Chrome. Untuk 36 frame dan ZIP gunakan `npm run test:offline -- --full`. Server uji sementara menyajikan isi dist pada origin terisolasi dengan HTTP cache dinonaktifkan. Kamera dan gangguan jaringan disimulasikan. Berkas data pribadi pengguna tidak dipakai.

### Bukti dan batasan

- Chrome desktop berhasil memulihkan unduhan pertama yang gagal, mendeteksi satu berkas cache yang dihapus dan memperbaikinya setelah terhubung lagi. Sebelum pemasangan opsional, cache hanya berisi index.html dan 28 aset build. Setelah penambahan PWA, uji membandingkan daftar cache dengan index.html, manifest.webmanifest, dist/assets dan dist/pwa.
- Tanpa jaringan, Chrome membuka rute Olympus melalui tab lain, memuat ulang halaman utama, memotret, mencuci, membuka amplop dan mengunduh JPEG. Kegagalan pembaruan mempertahankan versi lama. Dua tab menunda aktivasi sampai keduanya ditutup. Foto tetap bisa dibuka setelah versi baru aktif.
- Hasil uji penuh Chrome desktop dengan kamera virtual Olympus dan Gold 200 pada 26 Desember 2026 mencatat 36 frame tersimpan offline, 37,384 detik dari mulai cuci hingga amplop dibuka, dan 36 nama JPEG unik dengan signature JPEG dalam dua bagian ZIP. Tiap bagian memenuhi batas 64 MiB. Durasi ini hanya untuk lingkungan uji.
- Pengamatan permintaan selama alur tersebut hanya menemukan GET lokal yang diizinkan. Kode kamera meminta video tanpa audio. Metadata ekspor dibentuk secara lokal. Share memakai tujuan pilihan pengguna. Periksa lagi setelah konfigurasi hosting final tersedia.
- Ilustrasi SVG bodi memiliki catatan [sumber](CAMERA_REFERENCE_LIBRARY.md). Sebelum publikasi, tinjau penggunaan nama dan bentuk produk, bukti hak gambar onboarding.png dan catalog.png, serta lisensi dependensi. Pemberitahuan independensi sudah ada di Settings. Jangan sertakan lembar uji lokal film-review.html dalam rilis.
- npm melaporkan deprecasi glob 11.1.0 melalui workbox-build. Plugin PWA juga memakai opsi build inlineDynamicImports yang ditandai usang. Pantau pembaruan paket build sebelum rilis.

### Pemeriksaan perangkat yang masih diperlukan

1. Catat model, OS, versi browser dan origin yang sama pada iPhone Safari serta Android Chrome. Buka secara online, pilih Archive & settings → Settings, tunggu Ready offline. Jika belum lengkap gunakan Refresh status.
2. Aktifkan mode pesawat dan pastikan Wi-Fi mati. Buka ulang URL yang sama di browser biasa. Periksa roll lama dan foto di arsip. Jangan menghapus data situs.
3. Coba setiap kamera, rotasi terkunci, izin ditolak, flash atau torch sesuai perangkat, perpindahan aplikasi, dan pemulihan frame. Catat resolusi, keterlambatan shutter, waktu simpan dan respons finder.
4. Gunakan roll uji penuh. Ukur waktu cuci, uji interupsi dan cek hasil ekspor JPEG serta semua bagian ZIP. Periksa tanggal, watermark, tampilan foto di galeri sistem, Share, pembatalan dan ruang terbatas.
5. Sambungkan kembali jaringan. Saat ada pembaruan, biarkan tab kedua terbuka, selesaikan pekerjaan dan tutup semua tab. Buka kembali dan pastikan arsip serta roll aktif tetap terbaca.

Status rilis tetap tertunda sampai uji perangkat fisik, hak penggunaan dan hosting HTTPS produksi ditinjau. Pengujian Olympus yang dikonfirmasi pemilik berlaku untuk Fase 11.

### PWA opsional

Uji produksi menggunakan profil Chrome sementara di luar mode privat. Chrome membaca manifest tanpa kesalahan dan tidak melaporkan hambatan pemasangan. Uji memeriksa mode standalone, URL awal, ukuran PNG, ikon maskable, tautan Apple, 26 gambar pembuka untuk 13 kombinasi layar dan skala, serta manifest saat offline. Setelah penambahan /install, pratinjau HTTPS lokal menyajikan 63 berkas cache dan sw.js sesuai build. Uji tests/install.browser.mjs memakai Chrome dengan simulasi user agent, navigator.standalone, media query display-mode serta event pemasangan. Pada perangkat fisik buka /install dari Safari atau Chrome, tambahkan Rolla dan jalankan melalui ikon baru. Pastikan Settings → Launch mode menampilkan Standalone. Catat versi OS dan status bila Browser masih terlihat. Uji pemasangan pada perangkat fisik tetap diperlukan.

Pada iPhone, ekspor dahulu foto penting dari Safari. Tambahkan lewat Share → Add to Home Screen dan aktifkan Open as Web App jika tersedia. Pada Android, gunakan opsi instalasi Chrome jika tersedia. Buka ikon Rolla saat online dan periksa kembali Ready offline di Settings. Verifikasi ikon, layar pembuka saat aplikasi dimulai dari keadaan tertutup, tampilan tanpa bilah alamat, izin kamera, landscape di kamera, dan pemulihan sesi setelah membuka ulang tanpa jaringan. Catat jika penyimpanan aplikasi terpisah dari browser.

### Perbandingan profil rolla-6

Setelah build, jalankan `ROLLA_COMPARE=1 node tests/films.browser.mjs` untuk membuat dist/film-comparison.html dari tiga foto uji lokal. Tinjau versi lama dan baru dengan komposisi, kamera M35, sumber serta seed yang sama. Periksa potret, cahaya hangat, dan senja. Lembar perbandingan hanya untuk evaluasi lokal dan tidak disertakan dalam cache PWA atau build rilis normal.

Snapshot kedua generasi mengukur abu-abu, warna hangat, hijau dan langit. Uji tambahan memeriksa urutan kanal pada sampel rona kulit, batas pergeseran warna, variasi grain, kontras monokrom dan pemilihan engine lama pada 18 pasangan kamera-film. Chrome menguji JPEG baru pada ketiga kamera serta distribusi grain Gold setelah ekspor dan pengecilan ke lebar 390 piksel. Konfirmasi visual pada foto ponsel asli tetap diperlukan.

## Light leak artistik

Uji unit mencakup 200 seed, panjang roll 1–36, kondisi pintu terbuka, tepi, intensitas, monokrom, kontinuitas strip, hasil parsial dan retry. Jalankan node tests/printLeak.browser.mjs dengan ROLLA_SHOTS menunjuk ke direktori uji untuk membuat contoh lokal dist/light-leak.html. Contoh memakai fixture SpaceX yang sama pada M35 dengan Gold 200 dan HP5 Plus. Jangan sertakan halaman uji dalam rilis.

Chrome dengan kamera simulasi memverifikasi satu efek pada roll satu foto dan enam efek pada satu percobaan 36 frame tanpa jaringan. Amplop tersedia dalam 37,317 detik dan ekspor menghasilkan 36 JPEG di dua bagian ZIP. Hasil browser pada foto uji bukan penilaian kualitas di iPhone fisik.
