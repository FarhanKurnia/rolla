# Rolla rendering contract

## Inputs and boundaries

Preserve original bytes separately. Keep sensor ISO, nominal stock ISO and exposure compensation distinct. Use the natural finder even for monochrome stock. Preview composition and orientation must match intended output within tested framing limits. Never leak captures through thumbnails, negatives or progress UI.

## Processing order

1. Decode and normalize known input color information. Respect device orientation, crop to 3:2 or 2:3 and avoid double rotation. Target 6–12 MP adaptively without upscaling inadequate sources.
2. Apply moderate reference-supported optics. Crop only when the source permits. Validate softness, vignette, distortion and local contrast individually. No invented lens precision.
3. Interpret exposure with the selected camera, nominal stock and available device facts. Control low-light limitations and retain ambient color. Do not infer precise scene light from processed phone images.
4. Interpret recorded accidental openings only where mechanically possible. Use stored film position, timing, observations and seed. Keep images partly recognizable. Validate affected frames before finalizing. Terapkan juga light leak artistik jika ada catatan cuci versi 1. Jangan tambahkan kerusakan acak lain.
5. Apply [stock-specific response](FILM_SPECIFICATIONS.md), curves, shadows and highlights. Shape monochrome channels and midtones separately for Tri-X and HP5.
6. Scale balanced grain with resolution and luminance. Add subtle halation or bloom only with reference support. Keep parameters stable across rolls of a version.
7. Check clipping and color, encode high-quality sRGB JPEG, then derive a lightweight thumbnail. Store [result provenance](DATA_MODEL.md). No border, watermark or editing on internal results.

## Execution and reproducibility

Start with one full-resolution frame in flight. Bound buffers, release resources per frame and checkpoint validated outputs. Prefer workers. Test WebGL2 loss and Canvas fallback. For identical input, orientation, settings, profile and engine versions, event data and seeds, retries must reproduce the same result. Persist renderer path where relevant. Measure cross-device tolerances separately. Keep versioned expected outputs. Never silently rerender completed photos.

## Phase 7 implementation

The standalone renderFrame entry point in src/rendering/index.ts takes a verified source Blob and its frame and roll metadata. The caller must reconcile storage, supply the matching original and enforce the reveal gate. The Phase 8 coordinator in src/application/development.ts commits the image, thumbnail and provenance together and checks the stored bytes before publication.

M1 v1 uses rolla-4 with the selected versioned film recipe. It bypasses M35 softening, vignette and shadow loss. Each frame requires an M1 simulation record with sun or cloud. Initial artistic RGB gain is 1 plus (Cloud) or minus (Sun) 0.14 times one minus normalized luminance, before leaks and stock response. No numerical aperture, shutter speed, scene metering or lens response is inferred. The finder stays natural.

Historical M35 rolls retain Gold 200 v1 on rolla-1 and Gold 200 v2 on rolla-2. V2 combines fine grain with two spatially correlated layers scaled to the long edge. Keep the same seed across strips and retries. The five other stocks use profile version 1 on rolla-3. The resolver in src/profiles/recipes.ts matches film ID and version. Color profiles adjust channel deviations and green response. Monochrome profiles combine channel weights before the curve and share a single luminance value across RGB even for simulated leaks. Unsupported combinations fail explicitly. Work is serialized in one execution context. A dedicated worker uses OffscreenCanvas when possible. Canvas on the main thread is the compatibility path. The default output ceiling is 6 MP, raised to 12 MP when the browser reports at least 8 GiB device memory. These are initial engineering limits. Never enlarge a small crop. Preserve dimensions in the result for retries. A decoded original and output can overlap in memory. Process 128 rows per strip with one source row of overlap at either end. Release bitmaps and canvas surfaces after use. Real mobile peak memory remains unmeasured.

WebGL2 and CPU apply the same integer neighborhood kernel. On context loss, redo the interrupted strip on CPU and continue. Provenance records the path, accelerated rows, crop, dimensions, versions, frame identity, source settings, image brightness proxy, effect parameters and seed. Average sRGB image brightness controls a bounded shadow penalty. It cannot establish actual scene illuminance. No sensor ISO substitution. No distortion, halation or bloom without reference validation.

The leak center uses the saved position while waiting for advance and the next position when ready. During rewind, approximate position by the remaining fraction of the saved frames. Immediate neighbors receive 32 percent of center strength. Duration changes intensity. The event seed fixes edge and spread. Cap accumulated exposure per pixel to protect detail. These are provisional simulation parameters. Bedakan kejadian pintu dari catatan light leak artistik saat cuci. Revisit strength and placement against real references during visual review.

## Export copies

Render one small “Shot on Rolla” mark in the lower-right corner after orientation on every developed export or share. Draw an orange seven-segment DD/MM/YYYY HH:mm stamp at lower left using the capture timestamp in the browser’s local timezone. Start from the clean result each time. Avoid unnecessary JPEG recompression. Retain full developed resolution, disclose degradation and use dates, roll and frame in names such as Rolla_20261224_R001_F01.jpg. Preserve selected metadata and label camera and film simulation separately from device fields. Exclude location and sensitive identifiers.

Use single JPEG, supported multi-file share or bounded ZIP for selections and full rolls. Handle cancellation, insufficient space and unsupported destinations without changing the library. Never export a thumbnail. Limit each ZIP to 64 MiB including directory overhead. Use the capture timestamp interpreted in the browser’s local timezone for the filename and DateTimeOriginal. Write the camera, stock and nominal ISO as a simulation description. After failed development and retry, recovery uses a separate re-encoded JPEG with no watermark or copied source metadata. Recovery keeps the original in local storage.

## Olympus mju-II v1 — profil awal

Engine rolla-5 menggunakan enam resep film berversi tanpa efek lensa M35. DX berasal dari ISO film terpilih. Saat Spot aktif, aplikasi mengambil sampel luminans tengah pada sentuhan awal shutter. Sisi sampel sebesar 12% dimensi terpendek video, diringkas menjadi 12 × 12 piksel. Koreksi simulasi 128 / max(1, luminans) dibatasi 0,65–1,45 dan disimpan bersama frame. Saat Spot mati nilainya 1. Saat cuci, pengali RGB sebesar 1 + (koreksi − 1) × (1 − luminans piksel ternormalisasi) diterapkan sebelum light leak dan respons film. Nilai ini tidak mengendalikan sensor.


## Rolla-6 untuk roll baru

Ketiga kamera memakai engine yang sama dengan parameter kamera masing-masing tetap terpisah. Versi film mengikuti tabel [profil cetak](FILM_SPECIFICATIONS.md). Profil sebelumnya memakai jalur pemrosesan asli termasuk saat pekerjaan cuci dipulihkan.

Pada film warna, kurva bekerja pada luminans, kemudian deviasi kanal, aksen hijau dan biru serta bias bayangan dan sorotan membentuk warna cetak. Pembatas kontinu pada rentang merah-jingga meredam pergeseran rona hangat tanpa deteksi wajah. Saat warna mendekati batas sRGB, kompresi deviasi memakai faktor bersama agar rasio antarkanal lebih stabil. Grain ditambahkan sesudahnya. Dua film monokrom memakai bobot RGB dan kurva berbeda. Ukuran spasial, kekuatan dan komposisi grain disimpan di setiap resep. Finder tetap natural.

## Light leak artistik versi 1

Pekerjaan cuci baru mencatat seed satu kali. Target dipilih secara deterministik dari 2–6 pada 36 frame. Untuk roll lebih pendek gunakan 1 hingga jumlah frame dibagi enam dan dibulatkan ke atas. Semua foto yang sebelumnya terpengaruh pintu dihitung satu kali, termasuk tetangga. Jangan mengurangi dampak pintu demi target artistik. Verifikasi cetakan yang sudah ada terlebih dahulu, lalu utamakan frame yang terkena saat pintu dibuka. Proses kandidat lain menurut urutan acak dari seed dan hanya hitung hasil yang berhasil. Urutan foto pada lembar kontak tetap mengikuti nomor frame.

Parameter awal memilih satu slot lebih kuat dengan peluang 25% per roll. Bila slot itu sudah terpenuhi oleh efek pintu, jangan menambahnya lagi. Pilih salah satu tepi, posisi, lebar dan panjang semburat dari seed. Campur kanal menuju putih dengan penekanan merah sampai emas pada film warna dan rasio setara untuk monokrom sebelum respons film. Intensitas puncak awal 0,105–0,20 untuk efek tipis atau 0,32–0,44 untuk aksen. Fungsi meredup hingga nol sebelum pusat foto. Angka ini parameter simulasi, bukan hasil ukur film fisik.
