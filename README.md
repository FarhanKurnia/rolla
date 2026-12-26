# Rolla — Stage 1 Free Access

Product specification v2.0. Phase 2 includes a local camera diagnostic separate from the future roll library. English UI and documentation, Indonesian project discussion.

## What this project is

A camera-first analog photography simulator. It aims to recreate the *experience and visual language* of selected physical film cameras, while using a phone camera as the capture device and a software rendering pipeline to simulate film characteristics.

This is **not** a generic camera app with vintage filters.

## MVP baseline

| Area | Decision |
|---|---|
| Product stage | Stage 1 — Free Access |
| Account | No login required |
| Backend | No backend required for MVP |
| Storage | Local-first |
| Cameras | 3 compact profiles |
| Film stocks | 6 film profiles |
| Film format | 35mm simulation |
| Roll capacity | 36 frames |
| Development | Batch development per roll |
| Primary UX | Physical-camera-inspired shooting experience |

### Cameras

1. Kodak M35 — basic fixed-focus PnS reference
2. Fujica M1 — classic compact PnS reference
3. Olympus mju-II / Stylus Epic — autofocus compact PnS reference

### Film stocks

1. Kodak Gold 200
2. Kodak Ultramax 400
3. Kodak Portra 400
4. Fujicolor C200
5. Kodak Tri-X 400
6. Ilford HP5 Plus 400

Camera and film names are used as reference targets for simulation profiles. The app must not imply official affiliation or exact chemical/optical equivalence.

## Documentation map

- [`docs/PRD.md`](docs/PRD.md) — product requirements, scope, functional requirements, acceptance criteria
- [`docs/DESIGN_SYSTEM.md`](docs/DESIGN_SYSTEM.md) — visual principles, interaction language, component rules
- [`docs/CAMERA_SPECIFICATIONS.md`](docs/CAMERA_SPECIFICATIONS.md) — per-camera reference and capability requirements
- [`docs/FILM_SPECIFICATIONS.md`](docs/FILM_SPECIFICATIONS.md) — six film profile requirements
- [`docs/USER_FLOWS.md`](docs/USER_FLOWS.md) — user journeys and state transitions
- [`docs/TECHNICAL_ARCHITECTURE.md`](docs/TECHNICAL_ARCHITECTURE.md) — approved architecture and technology boundaries
- [`docs/DATA_MODEL.md`](docs/DATA_MODEL.md) — local entities and persistence model
- [`docs/DECISIONS_AND_OPEN_QUESTIONS.md`](docs/DECISIONS_AND_OPEN_QUESTIONS.md) — confirmed decisions and unresolved questions
- [`AGENTS.md`](AGENTS.md) — instructions for Codex and other coding agents

## Delivery and workflow

Open the HTTPS site in an Android or iOS browser. Installation is optional. After assets are cached, core use works offline while browser data remains available. Clearing site data, eviction or changing origins can remove access to local photos. Export copies regularly. Check Archive & settings → Settings → Offline access before disconnecting. Refresh status retries missing files. Close all Rolla tabs after saving work to let a waiting update take effect.

**Optional Home Screen app.** Open /install in the system browser online or choose Install Rolla in Settings. Launch mode reports Browser for the current tab and Standalone for the Home Screen app. In Safari, choose Share → Add to Home Screen and enable Open as Web App if offered. In Chrome for Android use the browser’s Install app option when available. Open Rolla from the new icon online first, then check Settings for Ready offline. On iPhone the installed app may have a separate library. Finish and export existing rolls in the original browser before switching. Keep its site data.

One unfinished roll. Load interactively, compose through a natural viewfinder and keep captures hidden. After rewind, drag the cartridge to develop. Reveal only after at least one elapsed second per saved photo and successful processing or explicit partial completion. Open the envelope, browse the contact sheet and export selected images or a roll. Developed exports and shares carry the local capture date and time in orange (DD/MM/YYYY HH:mm) at lower left and “Shot on Rolla” at lower right. The library stays clean.

- [Roadmap and approval gates](docs/IMPLEMENTATION_ROADMAP.md)
- [Screen inventory](docs/SCREEN_AND_INTERACTION_SPEC.md)
- [Camera evidence](docs/CAMERA_REFERENCE_LIBRARY.md)
- [Rendering](docs/RENDERING_ENGINE.md)
- [Testing](docs/TESTING_STRATEGY.md)
- [Phase prompts](docs/CODEX_STARTER_PROMPTS.md)

## Local development

Use Node 24 and npm 11 (tested with Node 24.18.0 and npm 11.16.0). Run `npm ci` in a fresh checkout, then `npm run dev` and open the local URL Vite prints.

- `npm run test:browser` runs camera, roll and setup checks in local Chrome.
- `npm run icons` regenerates the checked-in Rolla icons and Apple launch images using Chrome. A normal build uses the PNG files in public/pwa directly.
- Run `npm run build` before `npm run test:offline` to exercise the actual production service worker in an isolated Chrome profile. Add `-- --full` for a full roll. Development mode leaves the worker disabled.
- `npm test` runs Vitest and React Testing Library in jsdom.
- `npm run lint`, `npm run format:check` and `npm run typecheck` validate the foundation.
- `npm run build` checks types and generates the static site in `dist/`. Run `npm run preview` for a local production preview.

Railway Websites static delivery is selected without Docker. Build with `npm run build`, publish `dist/` and leave the server start command unset. Verify SPA fallback and HTTPS on Railway before release. Git and deployment are deferred. The black Indonesian Fujica M1 five-view body study is available at /m1-review. Select Fujica M1 from the home flow for interactive film loading, simulated weather selection and shooting. The review route remains static.

Visit /olympus-review to inspect the six Olympus mju-II views. Swipe the front cover left to open or right to close. This isolated review does not change a roll or open the phone camera.

Visit /m35-review to inspect the layered yellow M35 illustrations. Hide markers to compare the five views with references. This page does not open the camera or change a roll.

## Roll foundation

The Phase 3 domain and persistence modules are independent of the camera diagnostic. The home screen guides new visitors through local storage disclosure, camera selection, film selection and review. Load film saves an active roll in the loading state. Reload to resume any of the three cameras. Olympus starts each session with the cover closed. Choose Kodak M35 or Fujica M1 to use simulated loading, live capture, advance and manual rewind. Both body and finder remain landscape when the screen is locked in portrait. Slide the wheel right or turn the crank clockwise. The labeled buttons also work without gestures.

**Olympus mju-II** — Open the back, insert the cartridge, align the leader and close the back. After automatic loading, swipe the cover left and tap the finder. Hold the shutter to prepare and release to shoot. Use Flash and Timer together or tap Spot for simulated center metering. Close the cover from the panel or swipe right on the front. After automatic rewind, wait for E and open the back to remove the cartridge. The static six-view study remains at /olympus-review.

**Local photo lab:** All three cameras accept all six stocks. Older rolls retain the selected stock and version. After rewind and removal, drag the cartridge into the lab or tap Develop roll. Allow at least one second per photo (36 seconds for a full roll) and wait for verification. Open the envelope to view the contact sheet. The latest sheet returns after reload until another roll is loaded. Open Archive to revisit earlier rolls. Tap a developed frame for full-size detail, swipe or use the arrows, and open Info for device and simulation metadata. Select marks multiple frames. Settings shows browser estimates and privacy information. Manage originals checks the developed images and requires explicit confirmation before removing sources. Export a photo, selection or roll as full-size marked JPEGs. Multiple photos can be downloaded in ZIP parts of up to 64 MiB. Deleting photos permanently removes their associated sources after confirmation. The archive hides empty rolls. Settings provides recovery JPEGs for failed frames after retry, even if the roll is hidden. Keep site data in the same browser and origin.

Use the application coordinator in src/application/rolls.ts to open and reconcile the library, then use the current roll revision for actions. Capture inputs require a decoded source and a stable operation ID for retries. After a storage interruption run recovery before retrying. See [storage details](docs/DATA_MODEL.md).

## Local camera test

Visit /camera-test via localhost on the development computer. Choose Start camera to request video only. Save one test photo, check the reported dimensions, reload on the same origin and verify the sample decodes. Confirm deletion before trying Force video frame. Stop camera or leave the page to release the stream. Browser storage can be cleared or evicted.

Export report downloads non-identifying capability fields and sample metadata as JSON. Export test JPEG generates a 1200 × 800 card. Neither includes captured pixels. This probe uses a dedicated IndexedDB slot and bypasses roll workflows. It never exports the original.

Run `npm run test:browser` with desktop Chrome installed for the Playwright virtual-camera and two-tab OPFS tests. A phone needs its own trusted HTTPS origin. Plain HTTP to the computer's LAN IP is insufficient. Use the local preview below for physical iPhone testing.

### Private HTTPS preview on macOS

On a trusted network run `npm run preview:ios`. It builds dist and serves that snapshot on the private IPv4 address of en0 at port 4173. Set ROLLA_INTERFACE if Wi-Fi uses a different interface. Rebuild and restart after edits. Only use this development preview while testing.

AirDrop only the printed public Rolla-Test.cer file from the Mac to your own iPhone. Verify the source and SHA-256 fingerprint. Never transfer .key files. Install the downloaded profile and enable full trust for the matching Rolla Local Test root under Settings → General → About → Certificate Trust Settings. See [Apple profile installation](https://support.apple.com/en-us/102400) and [trust guidance](https://support.apple.com/en-us/102390). Open the printed camera-test URL in Safari. Stop if a certificate warning remains.

Use Ctrl+C in the server terminal to stop a manually started preview. Remove the test profile from Settings → General → VPN & Device Management after testing. Temporary credentials stay outside the workspace, expire after seven days and are reused on the same IP while valid. The issuer key is discarded after signing. If the IP changes or temporary files expire or disappear, restart, remove the old profile and install the matching new one. New origins have separate storage.

## Status labels

Use these labels consistently:

- **CONFIRMED** — explicitly agreed product decision.
- **PROPOSED** — recommendation, not yet approved.
- **NEEDS_VALIDATION** — must be checked against reliable references or device tests.
- **OUT_OF_SCOPE** — explicitly excluded from Stage 1.
- **TBD** — decision not made yet.

## Important product guardrails

- Do not implement accounts, subscriptions, cloud sync, creator marketplace, or community features in Stage 1.
- Do not fabricate camera hardware capabilities.
- Do not claim the phone's physical aperture, focus mechanism, shutter mechanism, or flash behaves like the referenced film camera.
- Keep originals separate by default. Remove manually only under the approved retention and deletion rules.
- Never lose an undeveloped roll because of an app crash or interrupted development.
- A camera control shown in the UI must either work, be clearly simulated, or be omitted.
