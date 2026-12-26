# Rolla camera specifications

Stage 1 has three compact profiles. [Reference evidence](CAMERA_REFERENCE_LIBRARY.md) and device tests answer separate questions. Record model, variant, version, silhouette, dimensions, materials, markings, control placement, sources, confidence, gesture, simulation, hardware needs and fallback for each control. Keep unknown facts unavailable in UI.

## Kodak M35 — yellow

Reference: fixed 31 mm f/10 lens, 1/120 s, focus free from 1 m, manual transport, built-in flash. Preserve the plastic silhouette and mechanical counter. No LCD, manual aperture, shutter dial or invented zoom. Validate exact switch, indicator, counter progression and proportions before artwork approval.

- Open latch and back, lift crank, insert cartridge, lower crank, attach leader at second perforation to spool, advance slightly, check alignment and close. Simulate the manual's two advance and shutter preparation cycles. Counter reads 1 with zero persisted captures. Do not acquire images during preparation.
- Use a body shutter and dedicated viewfinder touch area. After a successful save require wheel advance on the body or through a labeled viewfinder interaction before another capture. Persist readiness. At 36 enter full.
- Simulate controlled exposure limitations on the phone source. Use device focus lock when supported, otherwise autofocus if available. Do not claim physical aperture or shutter changes.
- To rewind, press the bottom release, turn the top crank clockwise, open the back after completion, lift the crank and remove the cartridge. Opening early can cause a light leak.

### Phase 6 implementation limits

The physical controls are simulated. Counter 1 after preparation is documented. Later display numbers follow saved count and advance state as an approximation pending validation. The rewind ring uses four quarter-turn inputs for interface progress. This is not a measurement of mechanical turns. Turn clockwise or use the alternative button. Slide the wheel to the right in camera coordinates. The open-door rendering does not preview photographs.

The camera requests focus hold only with a reported focal distance and verifies the resulting mode and distance. Otherwise it attempts continuous autofocus when offered. The [Image Capture specification](https://www.w3.org/TR/image-capture/) separates still flash from continuous torch. The front switch requires a live track. A reported still flash request does not establish that the flash fired. Lighting resets when the stream stops. Fixed exposure settings are simulation metadata for later rendering. No physical aperture or shutter override is claimed.

## Fujica M1 — Indonesian classic

Confirmed identity and no external flash accessory. Validate the actual unit before enabling controls. Do not reuse M35 geometry or infer parts from MA-1 or MF. Verify lens, focus, exposure selector, flash hardware, counter, advance, rewind, latch and loading sequence. Keep unverified facts unknown. Reproduce a verified shoe visually without accessory interaction. Use the natural finder and interactive loading and transport only as supported by evidence.

### Phase 11 interactive M1 preview

The owner approved proceeding from the five-view study. The [reference library](CAMERA_REFERENCE_LIBRARY.md) records visible controls. Use the left-side latch, lift the knob, seat the cartridge, lower the knob, thread the leader into the right spool, check the guides and close the back. In the simulation, wind, press without capturing, then wind to 1. Advance manually after each photo. After finishing, press the recessed release, turn the crank, lift the knob, open the door and remove the roll.

The rightward gesture, clockwise turns, single dry release, four rewind gestures and counter numbers are interaction choices pending hardware validation. Counts are illustrative. Buttons provide alternatives. Sun and Cloud affect the print only, starting on Cloud. The flash symbol and shoe are purely visual. Do not request flash, torch, a focus lock, aperture or shutter overrides. The device handles focus. Numeric optical specifications remain unknown.

## Olympus mju-II — Champagne/Silver

35 mm f/2.8 fixed focal length compact, automatic exposure and autofocus. Exclude Zoom variants and date imprint. Validate exact markings, flash modes, indicators and door interlock.

- Start new sessions with sliding cover closed. Swipe open, animate lens readiness, activate LCD and show rear view. Tap finder to compose. Closing stops preview and preserves the roll.
- Insert cartridge, align leader with mark and close back. Automatically prepare frame 1. Simulate DX recognition from stock ISO. Advance automatically after save. Automatic rewind on frame 36 or confirmed mid-roll rewind. Remove the cartridge manually.
- Touch shutter to prepare, release to capture. Disclose simulated half-press if optical lock unavailable. Never signal confirmed focus without device evidence. Use the 12-second self-timer and native or clearly simulated spot metering. Reflect actual flash availability.

### Batas simulasi Olympus

Mode yang mungkin diminta dari browser adalah auto, off dan fill, bergantung pada kemampuan yang dilaporkan. Red-eye dan night tidak ditiru. Tombol Flash dan Timer bersamaan atau alternatif Spot mengambil sampel tengah saat shutter ditekan. Pengukuran, half-press, DX dan motor film merupakan simulasi. Tidak ada jaminan penguncian fokus. Menutup penutup mereset mode. Setelah rewind selesai, E menandai film siap dikeluarkan. Membuka pintu lebih awal dapat menimbulkan light leak simulasi.

## Shared safeguards

Use natural preview, no instant review. Warn only on the first risky opening. Where mechanically possible, persist exposure events and apply light leak during development. A closed lens cover alone causes no leak. For flash-equipped references use photographic flash if supported, otherwise offer a clearly identified continuous torch only if available, else unavailable. Never invent charging status. Test each body and fallback against [screen requirements](SCREEN_AND_INTERACTION_SPEC.md).
