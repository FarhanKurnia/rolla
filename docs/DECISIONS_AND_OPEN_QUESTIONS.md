# Rolla decisions and open questions

## Confirmed product decisions

Current effective wording. IDs are stable. D-048 supersedes the former four-camera scope of D-006. See [PRD](PRD.md) for lineup and [flows](USER_FLOWS.md) for combined behavior.

| ID | Decision |
|---|---|
| D-001 | Free Access first. |
| D-002 | No accounts or login. |
| D-003 | Local-first. No backend or photo upload. |
| D-004 | Camera-first physical analog experience. |
| D-005 | Match each reference body and its controls. |
| D-006 | Three compact cameras in the MVP (revised by D-048). |
| D-007 | Six film stocks. |
| D-008 | 35mm simulation, maximum 36 saved frames. |
| D-009 | Batch development by roll. |
| D-010 | Modern utility UI and physical shooting UI. |
| D-011 | Hide captures and thumbnails until development. |
| D-012 | Natural viewfinder even for monochrome film. |
| D-013 | Advance follows the reference. |
| D-014 | One unfinished roll across the app. |
| D-015 | After first save, finish and develop before switching cameras. |
| D-016 | Early finish forfeits unused frames after confirmation. |
| D-017 | Short minimum development delay. |
| D-018 | Physical counter follows each model. |
| D-019 | Multiple relevant camera perspectives. |
| D-020 | Dedicated viewfinder. |
| D-021 | Portrait utilities and landscape camera interface. |
| D-022 | Hybrid 2D/3D visual production. |
| D-023 | Interactive film loading. |
| D-024 | Reference-specific rewind. |
| D-025 | Modern dark utilities with analog details. |
| D-026 | M35 fully interactive loading including preparation. |
| D-027 | M35 advance on body or from viewfinder. |
| D-028 | M35 physical shutter representation and dedicated touch area. |
| D-029 | M35 controlled exposure simulation. |
| D-030 | M35 device focus lock where supported, autofocus fallback. |
| D-031 | M35 manual rewind sequence. |
| D-032 | M35 opening a loaded back can cause simulated light leak. |
| D-033 | Classic Indonesian Fujica M1 reference. |
| D-034 | Light leaks across cameras where mechanically possible. |
| D-035 | Warn on first risky opening only. |
| D-036 | Mild to heavy leaks, image remains partly recognizable. |
| D-037 | No external flash accessory for M1. |
| D-038 | Champagne/silver Olympus mju-II. |
| D-039 | Manually swipe the Olympus cover. |
| D-040 | Opening leads to rear view. |
| D-041 | Touch shutter to prepare, release to capture. |
| D-042 | Disclose simulated interaction when optical focus lock is unavailable. |
| D-043 | 12-second Olympus self-timer. |
| D-044 | Olympus spot metering, native where available or simulated. |
| D-045 | No Olympus date imprint. |
| D-046 | Olympus automatic rewind after save 36. |
| D-047 | Olympus cover closed on new session. |
| D-048 | SLRs including Canon AE-1 excluded from Stage 1. |
| D-049 | Image Capture API with video frame fallback. |
| D-050 | Prefer identifiable main rear 1× camera, otherwise default rear. |
| D-051 | 3:2 landscape or 2:3 portrait developed images. |
| D-052 | Photo orientation follows device position. |
| D-053 | Adaptive 6–12 MP target where feasible. |
| D-054 | High-quality sRGB JPEG output. |
| D-055 | Moderate reference-based lens simulation. |
| D-056 | Controlled analog low-light limitations. |
| D-057 | Torch as disclosed limited alternative if photographic flash unavailable and relevant. |
| D-058 | No location permission. |
| D-059 | Prioritize resemblance to validated film references. |
| D-060 | Balanced grain by stock. |
| D-061 | Subtle halation and bloom only where appropriate. |
| D-062 | Controlled film response preserving ambient color. |
| D-063 | Six initial artistic directions approved for calibration. |
| D-064 | Consistent stock parameters across rolls of the same version. |
| D-065 | Kerusakan akibat pintu terbuka memerlukan kejadian yang tercatat. Light leak artistik saat cuci memakai kejadian tersendiri sesuai keputusan di bawah. |
| D-066 | Final development without editing. |
| D-067 | Film borders only in library presentation. |
| D-068 | Small mandatory lower-right watermark on developed exports. |
| D-069 | Product name Rolla. |
| D-070 | Watermark text “Shot on Rolla”. |
| D-071 | Only exported and shared developed copies carry both the white watermark and an orange digital capture stamp (DD/MM/YYYY HH:mm, lower left). Keep internal photos and recovery copies clean. |
| D-072 | Hybrid darkroom and photo lab. |
| D-073 | Drag cartridge to start development. |
| D-074 | Animation with small actual progress indicator. |
| D-075 | Subtle distinction between color and monochrome presentation. |
| D-076 | Minimum one second per saved photo (1–36 seconds), including time away. Replaces the fixed 30 seconds. |
| D-077 | First reveal via interactive envelope, contact sheet, then photo detail. |
| D-078 | No reveal while the batch is running. |
| D-079 | Retry permanent failures then allow explicit partial completion with successful images. |
| D-080 | Roll number plus camera, stock, date and frame count. |
| D-081 | Hybrid archive with metadata and film strip thumbnails. |
| D-082 | Allow individual, selected and full-roll deletion after development. |
| D-083 | Keep originals by default. Manual removal only after verified development. |
| D-084 | Adaptive storage management. |
| D-085 | Single, selected and entire-roll export. |
| D-086 | JPEG, native share and ZIP depending on support. |
| D-087 | Export names include date, roll and frame. |
| D-088 | Selected metadata and simulation details without location. |
| D-089 | Original export only for recovery of permanently failed development. |
| D-090 | Hybrid navigation with immersive camera mode. |
| D-091 | English app interface. |
| D-092 | Railway Websites static delivery without Docker. Deployment needs separate authorization. |

## Confirmed cross-cutting choices

- Mobile web on Android and iOS from launch via HTTPS, no required installation. Core features offline once resources are ready. MacBook M1 for development, owner's iPhone for first physical tests. Android device QA also required.
- Before first save, camera and film are editable. Return to the active camera on launch unless recovery or development takes precedence. No normal abandon flow.
- P-001, P-002, P-004 and P-005 accepted with compatibility checks. P-003 (Capacitor) deferred and P-006 (native app storage) outside this release. P-007 becomes one mobile web vertical slice targeting both OS families.
- Session 9 approved the [stack and modular architecture](TECHNICAL_ARCHITECTURE.md), [domain model](DATA_MODEL.md), [roadmap](IMPLEMENTATION_ROADMAP.md) and five companion documents. Use English project files and Indonesian collaboration. Git deferred. Report after each phase and wait for approval. Physical camera validation is pending. No deployment.
- Phase 4 approved locally. Use the Rolla. wordmark with amber dot, illustrated onboarding, vertical camera cards, film list and roll review. Phase 4 accepted after user testing.
- Phase 5 approved locally for M35 artwork review. The user authorized proceeding to Phase 6.
- Phase 6 local M35 interaction. Both body and finder stay landscape, including a visual quarter-turn on portrait viewports. Advance by sliding right, rewind clockwise and provide accessible button equivalents. Warn once per roll on the first confirmed risky opening. User reported iPhone testing and authorized Phase 7.
- Phase 7 uses automated tests only. No visual review page. A recorded light leak primarily affects the frame at the film position, with lighter exposure on its immediate neighbors. Review visual results when darkroom is available. Phase 8 authorized locally.
- Phase 8 keeps all six stocks visible and restricts new M35 loads to Gold 200 until Phase 10. Never substitute a different profile on a saved roll. If no frames develop, keep the roll locked with all originals available for retry. User reported iPhone testing and authorized Phase 9.
- Phase 9 confirmed. Hide empty rolls while reserving their numbers. After confirmation, delete selected developed photos, thumbnails and associated originals. Retain failed sources, including when deleting a whole roll. After a failed retry, offer a recovery JPEG re-encoded without a watermark or original metadata.
- Name developed copies from the local date of capture. Include capture time and simulated profile details without location. Each ZIP part is limited to 64 MiB. Warn when estimated free site quota falls below 10% or below 100 MiB.
- Phase 10 authorized locally for all five remaining stocks with a separate blind review sheet. Retain existing Gold recipes and natural viewfinder. Owner reported completion of review and authorized Phase 11. Detailed blind scores and device measurements were not supplied.
- Phase 11 starts with the black Indonesian Fujica M1 using verifiable public references. Front review progressed to rear, top, base and open-back illustrations. Owner authorized the interactive M1 after five-view review. Owner authorized moving on from M1 to Olympus. Detailed physical M1 results were not supplied.
- M1 approved choices include manual preparation to counter 1 with alternative buttons, release and crank rewind, Sun and Cloud as print brightness simulation, visual lightning symbol only, device focus, no external flash or torch, and six stocks without M35 lens effects. Real-device review and physical control measurements remain open.

## Open decisions and validation

| Topic | Status | Resolve by |
|---|---|---|
| iPhone model/iOS, Android matrix, minimum browser and viewport, rotation lock device validation, HTTPS test origin | TBD | Phase 2 baseline, before release for support floor |
| Lens identification, actual resolution, flash/torch, focus lock, metering, storage, background and multi-file behavior | NEEDS_VALIDATION | Physical device trials in phases 2, 7, 9 and 12 |
| Exact body markings, M1 controls/manual, mju-II variant details, door interlocks | NEEDS_VALIDATION | Before affected controls or final assets |
| Typography, visual tokens and other camera gestures | PROPOSED | Design review |
| Light leak intensity, grain appearance, optical and stock calibration, renderer tolerances and performance | NEEDS_VALIDATION | Phases 6–11 |
| Empty roll exit | TBD | Before changing the existing pre-capture selection flow |
| Native sharing, metadata interoperability, ZIP memory and site quota behavior | NEEDS_VALIDATION | Physical iPhone and Android trials |
| Stable domain, SPA fallback verification and public deployment | TBD | Before deployment |
| Rights for images, trade dress, names and any disclaimer | NEEDS_VALIDATION | Before public release |

## Olympus visual review

The owner approved the Champagne non-Zoom study and interactive controls. Keep date controls excluded and keep the app-level export stamp independent of camera features.

### Fase 11 — keputusan Olympus yang disetujui

- Hanya tawarkan mode flash yang dilaporkan API. Bedakan permintaan flash dari keberhasilan menyala. Beri label cahaya kontinu pada torch dan beri tahu pengguna jika cahaya tidak tersedia.
- Flash dan Timer bersamaan atau tombol Spot mengaktifkan pengukuran tengah simulasi. Simpan koreksi pada sentuhan awal shutter dan terapkan saat cuci. Fokus dan eksposur asli mengikuti ponsel.
- Izinkan simulasi buka pintu sebelum rewind selesai dengan risiko light leak. Peringatan sekali per roll. Interlock fisik masih perlu diverifikasi.
- Gunakan enam film, finder natural dan tanpa efek optik tambahan. Hasil dan kemampuan Safari perlu diuji pada perangkat fisik.

## Fase 12 — keputusan yang disetujui

- Pemilik menyatakan hasil uji Olympus di iPhone sesuai dan menyetujui Fase 12. Rincian perangkat, kapabilitas kamera dan hasil uji offline fisik belum tersedia.
- Pembaruan menunggu semua tab Rolla ditutup. Jangan memicu reload otomatis atau memutus sesi yang sedang berjalan.
- Tampilkan kesiapan offline dan kondisi berkas belum lengkap hanya di Settings. Gunakan Refresh status untuk memeriksa ulang.
- Pemasangan PWA opsional disetujui untuk akhir Fase 12. Gunakan monogram R krem dengan titik kuning di latar hitam untuk ikon dan layar pembuka. Pertahankan akses web biasa dan orientasi landscape khusus kamera.
- Pemilik melaporkan ikon membuka Safari dan opsi Open as Web App tidak muncul. Versi iOS serta penyebabnya belum terkonfirmasi. Halaman /install dan status Launch mode di Settings disetujui. iPhone memakai panduan Safari. Android memakai dialog browser jika tersedia.
- Persetujuan ini mencakup pengembangan lokal. Publikasi masih menunggu hasil uji perangkat dan tinjauan hak penggunaan.

## Kalibrasi setelah Fase 12

Pemilik melaporkan pemasangan berhasil dan memilih karakter vintage yang jelas dengan warna kulit tetap wajar. Kalibrasi meliputi enam film, termasuk perbedaan kontras, tekstur grain dan detail bayangan pada dua film monokrom. Profil baru berlaku untuk roll baru. Penilaian hasil pada foto iPhone dan perbandingan dengan cetakan fisik masih terbuka.

## Light leak artistik saat cuci

Pemilik menyetujui efek pada setiap roll. Target acak 2–6 foto untuk 36 frame dan lebih sedikit untuk roll pendek. Sebagian besar tipis dan sesekali satu lebih kuat. Rentang warna merah-oranye hingga keemasan dan film hitam-putih tetap monokrom. Hitung setiap foto yang terpengaruh pembukaan pintu satu kali dan jangan menumpuk efek artistik pada foto itu. Mekanisme pembukaan pintu tetap berlaku meskipun jumlahnya melampaui target. Ini pilihan artistik aplikasi dan tidak menyatakan kamera asli selalu bocor.

## Change log

- v2.1 — Phase 1 foundation and Railway static hosting decision. Git remains deferred.
- v2.0 — Phase 0 aligns the nine planning sessions. Replaces provisional platform, preview, retention and timing rules, reduces lineup and adds recovery, reveal and export requirements. No implementation or device validation in this phase.
- v1.0 — Initial four-camera proposal and product baseline.
