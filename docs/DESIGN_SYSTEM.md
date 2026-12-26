# Design System
## Rolla — Stage 1

- Status: **Design principles confirmed; visual tokens and detailed layouts are proposed**
- Related docs: `PRD.md`, `CAMERA_SPECIFICATIONS.md`

---

## 1. Design vision

The interface should feel like operating a real analog camera. It should not look like a generic smartphone camera with a vintage overlay.

The product has two complementary interface modes:

1. **Camera experience:** highly physical, camera-specific, tactile, and immersive.
2. **Utility experience:** clear modern application UI for selecting cameras, loading film, managing rolls, developing, browsing, and exporting.

The camera viewfinder is the emotional center of the product.

## 2. Core design principles

### 2.1 Physical fidelity

- Reproduce the reference camera's recognizable silhouette, layout, proportions, labels, and control placement as closely as practical.
- Use reference photography from front, rear, top, and close-up angles.
- Do not invent physical components.
- Do not add an LCD display to a camera that does not have one.
- If a digital overlay is required for usability, make it visually integrated and do not imply it is part of the original hardware.

### 2.2 Camera identity

Each camera must have its own visual composition. Do not use one generic camera template with different colors.

Distinctiveness may include:
- Body shape and proportions.
- Lens and viewfinder placement.
- Flash placement.
- Shutter placement.
- Labels, markings, and texture.
- Camera-specific control layout.
- Camera-specific shooting interaction.

### 2.3 Honest simulation

Visual authenticity must not misrepresent hardware behavior.

Examples:
- A simulated aperture control must not claim to physically change the phone lens aperture.
- A software focus effect must not be described as optical manual focus.
- A simulated shutter-speed control may affect exposure rendering, but is not the physical shutter speed of the phone camera unless the capture API confirms that capability.
- Flash control must reflect actual device flash/torch support and state.

### 2.4 Tactile interaction

- Controls should have clear pressed, active, disabled, and unavailable states.
- Shutter should have a short press animation and immediate capture feedback.
- Use sound and haptics only when enabled and supported.
- Avoid excessive animation that delays capture.

### 2.5 Utility clarity

Selection, library, development, and settings screens should prioritize readability and predictable navigation. They may use a modern visual language while retaining analog-inspired materials and typography.

## 3. Interface modes

### 3.1 Camera mode

- Full-bleed or near-full-bleed camera composition.
- Physical body framing appropriate to the reference.
- Preview window positioned where a viewfinder/display would be represented.
- Physical controls as primary interaction surfaces.
- Frame counter and status indicators integrated carefully.
- Minimal unrelated app chrome.

### 3.2 Utility mode

- Clear hierarchy and navigation.
- Film/camera cards with concise specifications.
- Roll-based library.
- Development status and progress.
- Accessible text and touch targets.
- Avoid skeuomorphic controls when they reduce clarity.

Use hybrid 2D/3D production, independent moving layers and relevant perspectives per camera. Give the natural viewfinder its own immersive surface. Keep camera navigation separate from hardware markings. Use English utility copy, modern dark surfaces and subtle analog accents.

Drag the cartridge into a hybrid darkroom with subtle color or monochrome cues and small actual progress. Never show user photos as decoration before reveal. Open an interactive lab envelope once, then use the archive and contact sheet. Borders belong only to library UI. See [screen details](SCREEN_AND_INTERACTION_SPEC.md).

## 4. Design tokens

The following are starting tokens, not final brand decisions.

### 4.1 Color palette

| Token | Proposed value | Usage |
|---|---|---|
| `color-bg` | `#11110F` | Main dark background |
| `color-surface` | `#1C1C19` | Utility surfaces |
| `color-surface-raised` | `#292923` | Elevated panels |
| `color-text-primary` | `#F3F0E7` | Primary text |
| `color-text-secondary` | `#B5B0A4` | Secondary text |
| `color-border` | `#555247` | Subtle boundaries |
| `color-accent-yellow` | `#E6B82E` | Camera/film accent |
| `color-status-success` | `#6D9B75` | Success |
| `color-status-warning` | `#D59B42` | Warning |
| `color-status-error` | `#C96559` | Error |

Camera body colors must come from validated reference imagery, not from these global tokens.

### 4.2 Typography

Proposed roles:
- **Display / camera markings:** condensed or industrial sans-serif, used sparingly.
- **Utility headings:** legible sans-serif with strong hierarchy.
- **Body:** neutral sans-serif optimized for mobile readability.
- **Technical labels:** tabular numerals or monospaced style for frame counters and metadata.

Do not imitate proprietary camera lettering so closely that it creates trademark confusion. Exact font selection is TBD.

### 4.3 Spacing and shape

- Use a consistent 4-point base spacing scale.
- Use small radii for technical controls and larger radii for utility cards.
- Physical body geometry should be modeled from reference proportions rather than generic radius tokens.
- Touch target sizes must remain usable even if the visual control is small.

### 4.4 Texture and materials

Potential materials:
- Matte or slightly textured plastic.
- Brushed or satin metal.
- Glass lens reflections.
- Ribbed rubber grips.
- Printed or engraved markings.
- Subtle wear only if deliberately part of a camera profile.

Textures should be restrained and performance-conscious. Avoid noisy textures behind essential text.

## 5. Component inventory

### 5.1 Camera components

- `CameraBody`
- `ViewfinderWindow`
- `LensAssembly`
- `ShutterButton`
- `FlashUnit`
- `FlashModeControl`
- `FrameCounter`
- `FilmStatusIndicator`
- `ExposureMeter`
- `FocusControl`
- `ApertureControl`
- `ShutterSpeedControl`
- `CameraStatusOverlay`
- `CaptureFeedback`

Not every camera uses every component. Components must be composed according to each camera's capability profile.

### 5.2 Utility components

- `CameraSelectionCard`
- `FilmSelectionCard`
- `RollCard`
- `FilmBadge`
- `ISOIndicator`
- `DevelopmentProgress`
- `PhotoGrid`
- `PhotoDetail`
- `StorageUsage`
- `PermissionNotice`
- `EmptyState`
- `ErrorState`
- `ConfirmationDialog`

## 6. Interaction specifications

### 6.1 Shutter

States:
- `idle`
- `pressed`
- `capturing`
- `saved`
- `failed`

Behavior:
- Press begins visual/haptic feedback immediately.
- Prevent duplicate capture while capture is in progress.
- Increment frame count only after successful persistence.
- On failure, retain the previous frame count and show a recoverable error.
- Do not use a long animation that makes the shutter feel unresponsive.

### 6.2 Flash

States:
- `off`
- `auto` (only if supported by the camera simulation and device capability)
- `on`
- `unavailable`
- `charging` (only when the app is actually managing a supported flash state)

Do not display `charging` if the platform does not expose that state. Distinguish simulated camera flash mode from the phone's physical flash capability.

### 6.3 Film counter

- Utility count starts at 0/36 saved. Body counter follows the reference, including preparation before the first capture.
- Count only persisted captures.
- Full roll state must be obvious.

### 6.4 Dials and switches

- Controls should respond to tap, drag, or stepper interaction as appropriate.
- Include keyboard/accessibility support where applicable.
- Snap dial values to valid increments.
- Provide a textual value label so controls are not purely decorative.

### 6.5 Development

- Show a clear transition from exposed roll to development.
- Provide progress and recovery feedback.
- Atmospheric animation must not block processing or misrepresent actual chemical development.
- Reduced-motion preference should be respected.

## 7. Layout and responsive behavior

- Use portrait utilities, landscape camera bodies and adaptive photo detail. Photo orientation follows device position.
- Exact minimum viewport dimensions are TBD.
- The camera body should scale while preserving aspect ratio.
- Avoid cropping essential controls on small screens.
- Utility screens should support larger text and safe-area insets.
- Validate orientation lock behavior on devices. Preserve progress on rotation.

## 8. Accessibility and usability

- All controls need accessible names and state announcements.
- Maintain adequate hit areas even if the visual asset is small.
- Use text/icons in addition to color for statuses.
- Ensure readable contrast.
- Avoid flashing animations.
- Support reduced motion.
- Do not make sound necessary to understand an action.

## 9. Asset requirements

For every camera, collect:
- Front view.
- Rear view.
- Top view.
- Side view if relevant.
- Close-up of lens.
- Close-up of shutter.
- Close-up of flash and controls.
- Manual or trustworthy specification source where available.

For each asset, record:
- Source URL.
- Retrieval date.
- Usage/license status.
- Camera model and variant.
- Angle and visible components.
- Confidence level.

Do not use unlicensed product photos as final in-app assets. Reference images can guide original design work; public release requires asset and trademark review.

## 10. Design QA checklist

- [ ] Camera silhouette and proportions match reference.
- [ ] Control positions match reference.
- [ ] No nonexistent physical component is shown as real.
- [ ] Camera-specific controls are correct.
- [ ] Preview remains legible.
- [ ] Shutter is easy to operate one-handed.
- [ ] Frame counter is understandable.
- [ ] Touch targets are accessible.
- [ ] Small-screen layout works.
- [ ] Loading, error, unavailable, and disabled states exist.
- [ ] Utility screens remain clear and consistent.
