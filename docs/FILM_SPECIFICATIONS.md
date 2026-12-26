# Film Stock Specifications
## Six MVP profiles

Status: **Film lineup confirmed; rendering characteristics are target directions requiring calibration.**

The app simulates recognizable film-inspired characteristics. It must not claim to reproduce the exact emulsion, chemistry, scanner, or lab workflow.

## 1. Film profile requirements

Every film profile should be data-driven and versioned.

Suggested fields:
- `id`
- `displayName`
- `manufacturer`
- `filmType` (`color-negative` or `black-and-white`)
- `iso`
- `description`
- `colorResponse`
- `toneCurve`
- `contrast`
- `saturation`
- `grain`
- `highlightRolloff`
- `shadowBehavior`
- `halation`
- `developmentParameters`
- `profileVersion`
- `renderingEngineCompatibility`

Do not hardcode a film's look into a React component.

## 2. MVP lineup

### 2.1 Kodak Gold 200

- Type: Color negative
- ISO: 200
- Target direction: warm consumer color, golden highlights, nostalgic daylight character.
- Avoid: excessive orange cast or exaggerated vintage filter.
- Calibration scenes: daylight portrait, greenery, warm indoor light, high-contrast sky.

Gold v1 uses [Kodak E-7022](https://www.kodak.com/global/plugins/acrobat/en/consumer/products/techInfo/e7022/E7022.pdf) as a qualitative reference for daylight use, color saturation and fine grain. The stock curve, warmth, saturation and grain in src/profiles/gold200.ts are initial artistic parameters. Automated patch tests track changes. The first iPhone export review found v1 too smooth. Gold v2 keeps the color response and strengthens print-like grain to survive JPEG export and small-screen viewing. This is an artistic choice. Comparison with film scans and iPhone review of v2 are pending.

### 2.2 Kodak Ultramax 400

- Type: Color negative
- ISO: 400
- Target direction: vivid everyday color, punchier color response, flexible everyday use.
- Avoid: simply increasing saturation globally.
- Calibration scenes: street scene, greenery, mixed lighting, portrait.

### 2.3 Kodak Portra 400

- Type: Color negative
- ISO: 400
- Target direction: gentle skin-tone rendering, smoother contrast, controlled highlights.
- Avoid: flattening every image or making all skin tones identical.
- Calibration scenes: varied skin tones, portrait in daylight, shade, backlight.

### 2.4 Fujicolor C200

- Type: Color negative
- ISO: 200
- Target direction: natural consumer color with a distinct color balance and green response.
- Avoid: treating it as a generic cool preset.
- Calibration scenes: foliage, blue sky, neutral gray, portrait, daylight.

### 2.5 Kodak Tri-X 400

- Type: Black and white
- ISO: 400
- Target direction: classic monochrome contrast, pronounced tonal character, visible grain.
- Avoid: simple desaturation.
- Calibration scenes: high-contrast street, portrait, architecture, shadow detail.

### 2.6 Ilford HP5 Plus 400

- Type: Black and white
- ISO: 400
- Target direction: flexible tonal range, documentary character, balanced grain.
- Avoid: making it indistinguishable from Tri-X.
- Calibration scenes: same monochrome test set used for Tri-X.

### Phase 10 calibration

Initial v1 recipes for the remaining five films are artistic interpretations. Reference material for qualitative review includes [UltraMax](https://kodakprofessional.com/sites/default/files/wysiwyg/KodakUltraMax400TechSheet-1.pdf), [Portra](https://www.kodakprofessional.com/sites/default/files/2025-07/e4050.pdf), [C200](https://asset.fujifilm.com/www/us/files/2025-06/79a1ad75d6ce087912eb7f63bfebb1f1/films_c200_datasheet_01.pdf), [Tri-X](https://www.kodakprofessional.com/sites/default/files/wysiwyg/film/f4017_trix_320400.pdf) and [HP5 Plus](https://www.ilfordphoto.com/hp5-plus-bulk-length-film). No manufacturer curves or scans are embedded. Review the blind sheet, compare against licensed scans and check full-size phone captures before treating the looks as calibrated.

### Kalibrasi cetak untuk roll baru

Resep di src/profiles/prints.ts adalah interpretasi visual dengan engine rolla-6. Semua angka merupakan parameter artistik. Profil lama tetap tersedia untuk roll yang sudah tersimpan.

| Film | Versi | Karakter yang dituju |
|---|---|---|
| Gold 200 | 3 | Cahaya keemasan, hijau zaitun, hitam sedikit terangkat dan grain sedang |
| Ultramax 400 | 2 | Kontras kuat, langit biru pekat, bayangan sejuk dan grain lebih tegas |
| Portra 400 | 2 | Midtone terang, transisi lembut, warna pastel dan grain halus |
| Fujicolor C200 | 2 | Dedaunan hijau segar, biru cenderung sian dan grain relatif halus |
| Tri-X 400 | 2 | Kontras monokrom tinggi, hitam dalam dan grain paling kasar |
| HP5 Plus 400 | 2 | Bayangan lebih terbuka, rentang abu-abu panjang dan grain lebih rata |

## 3. Film ISO vs device ISO

These values must be separate.

- **Film ISO:** fixed nominal sensitivity associated with the selected film stock.
- **Device ISO:** actual sensor sensitivity selected by the phone camera API, if controllable.
- **Exposure index / compensation:** user or app exposure adjustment.
- **Push/pull:** development treatment that changes the rendering interpretation; not the same as changing the film's nominal ISO.

The UI must not imply that selecting ISO 400 film changes the physical sensor to ISO 400.

## 4. Rendering pipeline

Conceptual order:

1. Source capture acquisition.
2. Input normalization and color-space handling.
3. Camera/lens character simulation (where supported and justified).
4. Exposure interpretation.
5. Film response:
   - color response or monochrome conversion
   - tonal curve
   - contrast
   - saturation
   - highlight rolloff
   - shadow behavior
   - grain
   - halation (subtle and profile-specific)
6. Development treatment.
7. Output encoding and metadata.

The exact order may evolve based on technical validation, but stages must remain testable and independently understandable.

## 5. Preview and final rendering

- Keep live preview natural even with monochrome stocks. Share framing and orientation with final output.
- Process the highest practical source during development. Preserve ambient color with controlled white balance, balanced stock-specific grain and subtle reference-supported halation or bloom.
- Use consistent stock parameters across rolls. Kerusakan karena pintu dibuka membutuhkan kejadian yang tercatat. Light leak artistik saat cuci menggunakan seed terpisah dari profil film. Tidak ada goresan atau kerusakan acak lain.
- See [rendering contract](RENDERING_ENGINE.md) for controlled low-light behavior, calibration and output.
- Rendering must be deterministic for a fixed source, profile version, and engine version.

## 6. Calibration and quality assurance

Create a repeatable test set:
- Neutral gray and color chart.
- Skin tones across a range of complexions.
- Green foliage.
- Blue sky.
- Warm indoor lighting.
- Deep shadows.
- Bright highlights.
- Night/low-light scene.
- Fine texture suitable for grain evaluation.

For every profile:
- Compare against licensed or legitimately sourced reference examples.
- Keep a versioned set of expected outputs.
- Check that all six stocks are distinguishable.
- Check that monochrome films differ tonally, not only in grain.
- Avoid claiming scientific film emulation unless validated by appropriate measurement.

## 7. Film profile versioning

Each developed photo should retain:
- Film profile ID.
- Film profile version.
- Rendering engine version.
- Camera profile ID and version.
- Capture metadata.
- Development parameters.

Do not silently change the look of previously developed images when profiles are updated. No editing or re-render controls in Stage 1.
