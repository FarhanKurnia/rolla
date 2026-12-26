# Product Requirements Document (PRD)
## Rolla — Stage 1 MVP

- Document status: **Baseline v2.0**
- Product stage: **Stage 1 — Free Access**
- Audience: Product, design, engineering, QA, AI coding agents
- Primary language: English

---

## 1. Product overview

### 1.1 Product vision

Build a camera-first mobile photography experience that recreates the deliberate, tactile, and characterful experience of shooting with selected analog film cameras.

The product should feel like operating a physical camera, not applying a retro filter to a smartphone photo.

### 1.2 Product positioning

A local-first analog camera simulator with:
- Distinct camera body experiences.
- Selectable film stocks with differentiated rendering.
- 36-frame film rolls.
- A deliberate batch-development ritual.
- A local photo library and straightforward export.

### 1.3 Product principles

1. **Camera-first:** shooting is the primary experience.
2. **Physical fidelity:** camera UI follows the reference camera's physical design and control layout.
3. **Honest simulation:** distinguish simulated camera behavior from actual device hardware behavior.
4. **Film is a medium, not a preset:** film profiles affect the rendering pipeline, not just a superficial overlay.
5. **Intentional photography:** a roll and development create a deliberate workflow.
6. **Local-first privacy:** no account or cloud dependency in Stage 1.
7. **Recoverability:** captured frames and roll state must survive ordinary app interruption.

## 2. Goals and non-goals

### 2.1 MVP goals

- Deliver a believable physical-camera-inspired shooting experience.
- Support three distinct camera profiles.
- Support six differentiated film profiles.
- Let a user load a film stock into a 36-frame roll.
- Capture and persist frames locally.
- Develop a roll in a batch process.
- Browse and export developed photos.
- Work without account creation or backend connectivity.

### 2.2 Non-goals

The following are explicitly out of scope for Stage 1:
- Login, registration, user profile.
- Cloud backup, cross-device sync, restore from cloud.
- App subscription, payment, billing.
- Community creator program.
- Film marketplace, Film Pass, user-created film profiles.
- Social feed, comments, likes, public profile.
- Online sharing infrastructure.
- Advanced photo editor unrelated to film development.

## 3. Target users and use cases

### 3.1 Target users

- People who enjoy analog photography aesthetics and rituals.
- Smartphone photographers who want a constrained, intentional shooting workflow.
- Film-camera enthusiasts interested in experimenting with different camera and film combinations.

These are product hypotheses; validate them through user testing.

### 3.2 Core jobs to be done

- "I want to choose a camera that feels like a real analog camera."
- "I want to choose a film stock before I start shooting."
- "I want to take a limited number of photos instead of endlessly shooting."
- "I want to wait for a roll to develop and see the results together."
- "I want to keep and export my photos without creating an account."

## 4. MVP scope

### 4.1 Confirmed product configuration

| Item | MVP decision |
|---|---|
| Access | Free, no login |
| Storage | Local-first |
| Roll format | 35mm simulation |
| Frames per roll | 36 |
| Cameras | 3 |
| Film stocks | 6 |
| Development | Batch per roll |
| Backend | Not required |
| Cloud sync | Out of scope |

### 4.2 Camera lineup

| Camera profile | Category | Intended experience |
|---|---|---|
| Kodak M35 | Basic point-and-shoot | Simple fixed-focus shooting |
| Fujica M1 | Classic point-and-shoot | Compact classic shooting; exact capabilities need validation |
| Olympus mju-II / Stylus Epic | Autofocus point-and-shoot | Premium compact autofocus experience |

See `CAMERA_SPECIFICATIONS.md` for per-camera details and validation status.

### 4.3 Film lineup

| Film profile | Type | ISO | Intended rendering direction |
|---|---|---:|---|
| Kodak Gold 200 | Color negative | 200 | Warm, nostalgic consumer color |
| Kodak Ultramax 400 | Color negative | 400 | Vivid everyday color |
| Kodak Portra 400 | Color negative | 400 | Gentle skin tones, softer contrast |
| Fujicolor C200 | Color negative | 200 | Natural color, distinct green/color response |
| Kodak Tri-X 400 | Black & white | 400 | Stronger classic monochrome contrast |
| Ilford HP5 Plus 400 | Black & white | 400 | Flexible monochrome tonal response |

These are simulation targets, not guarantees of chemical equivalence. Film profile notes and rendering parameters are in `FILM_SPECIFICATIONS.md`.

### 4.4 Functional scope

**P0 — Required for MVP**

- First-launch introduction and local-storage disclosure.
- Camera permission request only when the user enters/activates camera capture.
- Camera selection.
- Film stock selection.
- Start a new roll.
- Camera viewfinder and preview.
- Capture and frame counter.
- Camera-specific controls and indicators.
- Roll status and finish-roll action.
- Batch development.
- Local photo library grouped by roll.
- Photo detail view.
- Export/share to device.
- Storage usage warning and low-storage handling.
- Crash-safe roll and development state.

**P1 — Desirable if time permits**

- Shutter sound toggle.
- Haptic feedback toggle.
- Optional camera operation sounds.
- Basic accessibility preferences.
- Additional development progress presentation.

### 4.5 Roll rules

- A roll contains a maximum of 36 frames.
- A frame number is consumed only after a capture has been successfully persisted.
- Failed capture or failed persistence must not silently consume a frame.
- A roll is associated with exactly one camera profile and one film profile at load time.
- Allow edits before first save. Then lock both selections until development or confirmed partial completion.
- A completed roll becomes eligible for development.
- A roll must not be silently deleted because the user closes the app.
- Only one unfinished roll. Keep completed rolls in the archive. No pre-development deletion.

## 5. Primary user journey

1. Launch app.
2. Read short introduction and local-storage disclosure.
3. Select a camera.
4. Select a film stock.
5. Load/start a roll.
6. Grant camera permission when requested.
7. Shoot up to 36 frames.
8. Finish the roll manually or when full.
9. Start batch development.
10. Review developed roll in library.
11. Open a photo.
12. Export/share the photo.

See [flows](USER_FLOWS.md), [screens](SCREEN_AND_INTERACTION_SPEC.md) and [decisions](DECISIONS_AND_OPEN_QUESTIONS.md) for mandatory interaction and recovery details.

## 6. Screen requirements

### 6.1 Onboarding

- Explain the product concept briefly.
- Explain that photos and rolls are stored on the device.
- Explain that uninstalling the app or clearing browser data may remove local content.
- Do not ask for camera permission before the user requests camera functionality.

### 6.2 Camera selection

- Show all three camera choices.
- Each camera must have a distinctive representation based on its physical reference.
- Show a concise camera description and the controls/features it supports.
- Do not display controls that the selected camera does not have.
- Clearly identify any simulated controls.

### 6.3 Film selection

- Show all six film stocks.
- Show film name, film type, ISO, and a short rendering description.
- Film selection is locked to the roll once shooting begins.
- Do not use a sample image as a promise of exact rendering.

### 6.4 Viewfinder / shooting screen

- Primary screen during shooting.
- Show live camera preview where permission and platform support allow.
- Use a physical-camera-inspired layout specific to the selected camera.
- Show frame counter in a way consistent with the reference design.
- Show only relevant camera controls.
- Provide accessible labels and touch targets even when visual elements mimic small physical controls.
- Clearly communicate camera unavailable, permission denied, or unsupported capability states.
- Shutter press must provide immediate visual feedback and avoid duplicate capture while a capture is in progress.

### 6.5 Roll overview

- Show camera, film, roll progress, saved frame count without images, and roll status.
- Allow the user to finish a roll.
- Confirm early finish and forfeited frames. Rewind per camera and remove the cartridge.
- Do not permit adding frames after a roll is closed.

### 6.6 Development

- Show which roll is being developed.
- Show progress and a clear status.
- Development must be deterministic for a given source capture, camera profile, film profile, and engine/profile version.
- If interrupted, resume or safely restart without duplicating or corrupting outputs.
- Do not delete original captures until successful development and retention policy are satisfied.
- Drag the cartridge into the darkroom. Require one elapsed second per saved photo and all results verified, or confirmed partial completion after retry. Show actual progress without image previews. Reveal via envelope and contact sheet.

### 6.7 Library

- Organize photos by roll.
- Display roll metadata: camera, film, date, frame count, development status.
- Support empty, loading, and error states.
- Keep undeveloped and developed states clear.

### 6.8 Photo detail and export

- Display developed image.
- Show relevant metadata.
- Allow export/share through platform-native capabilities where available.
- Export must not overwrite the original capture.
- Explain if an export is lower resolution or missing metadata.

### 6.9 Settings

- Camera permission status/help.
- Sound and haptic preferences if implemented.
- Storage usage and low-storage warning.
- App version and privacy/storage explanation.

## 7. Non-functional requirements

### 7.1 Reliability

- Persist roll and capture state promptly.
- Handle app backgrounding and process termination.
- Avoid losing a successfully captured frame.
- Make development recoverable.
- Use atomic or staged writes where supported.

### 7.2 Performance

- Preview should remain responsive on supported devices.
- Use natural preview with matching framing. Apply film only during development.
- Final rendering should be performed off the main UI thread where platform capabilities allow.
- Avoid blocking user interaction during batch development.
- Establish performance targets after selecting minimum supported devices.

### 7.3 Privacy

- No account required.
- No photo upload to a server in Stage 1.
- Request only permissions needed for the active feature.
- Explain local storage and its limitations.
- Do not include analytics that transmit image content or sensitive metadata.

### 7.4 Compatibility

- Android and iOS mobile web, no install. Minimum OS/browser versions are **TBD**.
- Camera capabilities vary by device.
- Unsupported features must degrade gracefully.
- Test on real devices; browser emulation alone is insufficient.

### 7.5 Accessibility

- Maintain adequate touch target sizes.
- Provide accessible names for controls.
- Do not rely on color alone for flash, battery, or roll status.
- Respect reduced-motion preferences where practical.
- Ensure high contrast for essential indicators.

## 8. Product analytics and success criteria

Stage 1 should be evaluated primarily through usability and reliability testing. If analytics are later added, keep them privacy-preserving and opt-in/appropriately disclosed.

Suggested qualitative success criteria:
- A first-time user can start a roll without assistance.
- A user understands how many frames remain.
- A user can finish and develop a roll without losing images.
- Users can distinguish the six film looks in blind comparison tests.
- Users can identify the different camera experiences.
- Users can export a developed image successfully.

Quantitative thresholds are **TBD** until baseline testing.

## 9. Risks

| Risk | Mitigation |
|---|---|
| Camera references are inaccurately modeled | Build a reference library and validate each camera |
| Device camera APIs differ | Use platform adapters and capability detection |
| Film looks feel too similar | Create test scenes and blind visual comparisons |
| Unintended framing differences | Validate preview crop against final framing |
| Local storage is evicted or cleared | Explain limitations, monitor storage, provide export |
| Development interrupted | Persist job state and make processing resumable |
| Physical UI reduces usability | Preserve accessible touch targets and clear feedback |
| Brand/trade dress concerns | Review trademark and licensing before public release |

## 10. Acceptance criteria

The MVP is acceptable when:

- [ ] App can be used without account creation.
- [ ] All three camera profiles are selectable.
- [ ] Each camera has a distinct, reference-based interface.
- [ ] Camera controls match documented capabilities or are clearly marked as simulated.
- [ ] All six film profiles are selectable.
- [ ] Film profiles create visibly distinguishable results under controlled test conditions.
- [ ] A roll supports up to 36 successfully persisted frames.
- [ ] Frame counter remains correct after app restart.
- [ ] A roll can be finished and developed.
- [ ] Development can recover from app interruption.
- [ ] Developed photos appear in a local roll-based library.
- [ ] Photos can be exported.
- [ ] Low-storage conditions are handled safely.
- [ ] Core functionality does not require a network connection once assets are cached.
- [ ] No Stage 2 or Stage 3 features are accidentally included.

- [ ] Hybrid camera perspectives, dedicated landscape viewfinder, physical advance, loading and rewind follow [camera rules](CAMERA_SPECIFICATIONS.md).
- [ ] No image leaks before reveal. Verify early finish, first risky opening warning, actual progress, retry and partial completion.
- [ ] English hybrid archive supports individual, selected and roll deletion, verified original cleanup and recovery-only original export.
- [ ] Single, multiple and roll exports preserve orientation, 3:2 or 2:3 framing, sRGB JPEG quality, selected metadata without location and one lower-right “Shot on Rolla” mark. Include the capture date and time in orange digital digits at lower left (DD/MM/YYYY HH:mm). No editing or baked borders.
- [ ] Test all 18 combinations and real devices per [test plan](TESTING_STRATEGY.md).

## 11. Release boundary

This PRD describes Stage 1 only. Future account, subscription, cloud, community, creator, and marketplace concepts must remain documented separately and must not expand the MVP without an explicit scope decision.
