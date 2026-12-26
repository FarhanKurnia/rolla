# Agent Instructions — Rolla

You are working on a camera-first analog photography simulator. Read this file and the documentation under `docs/` before making changes.

## 1. Source of truth

- `README.md` and `docs/*.md` define the current product intent.
- Confirmed decisions must not be silently changed.
- `NEEDS_VALIDATION`, `TBD`, and `PROPOSED` are not confirmed facts.
- If documents conflict, stop and report the conflict. Do not choose arbitrarily.
- When implementation reveals a product decision is required, document it in `docs/DECISIONS_AND_OPEN_QUESTIONS.md`.

## 2. Product scope

Stage 1 is a free, no-login, local-first MVP.

In scope:
- Three compact profiles: Kodak M35, Indonesian Fujica M1, Olympus mju-II Champagne/Silver.
- Six film profiles: Kodak Gold 200, Kodak Ultramax 400, Kodak Portra 400, Fujicolor C200, Kodak Tri-X 400, Ilford HP5 Plus 400.
- 35mm-style rolls with 36 frames.
- Camera preview, capture, camera-specific UI controls, roll management, batch development, local library, export, storage status, basic settings.
- Offline operation for core features after browser assets are ready. Android and iOS mobile web, no install required.

Out of scope:
- SLRs, native packaging, editing and location access.
- Authentication, user profiles, cloud backup/sync.
- Subscription or payment.
- Community, creator tools, film marketplace, Film Pass.
- Social feed, likes, comments, sharing network.
- Backend services unless a documented technical requirement proves one is essential.

Do not add out-of-scope features "for future readiness". Prefer clean extension points over speculative infrastructure.

## 3. Camera fidelity rules

- The UI should resemble the selected physical camera as closely as practical.
- Each camera must have its own layout, silhouette, materials, control placement, labels, and interaction model.
- Do not force every camera into one generic camera template.
- Do not invent physical controls or hardware specifications.
- Verify details against reliable photographs, manuals, and technical references before implementing.
- Fujica M1 details are explicitly marked for validation in `docs/CAMERA_SPECIFICATIONS.md`.
- A physical camera's original controls can be represented by touch interactions, but clearly distinguish physical fidelity from actual phone hardware capability.
- Do not imply that a UI aperture ring changes the phone lens aperture unless the device API actually supports it.
- Do not imply that simulated focus changes optical focus unless supported by the device. Software focus effects must be described as simulation.
- Do not use a camera brand's logo or trade dress in a way that implies endorsement. Use reference-inspired product styling; confirm trademark/licensing requirements before public release.

## 4. Photography and rendering rules

- Keep capture, normalization, camera/lens simulation, exposure, film response, development, and export as separate conceptual stages.
- Film stock ISO is not the phone sensor ISO. Keep them separate in data and UI.
- Do not hardcode film looks into screen components.
- Film profiles must be data-driven and versioned.
- Rendering engine and film profile versions must be stored with each developed photo.
- Do not claim exact reproduction of a film emulsion, chemical development, or optical lens.
- Keep live framing consistent with the intended crop. Preview is natural. Hide captured images until the batch reveal gate opens.
- Never overwrite or automatically purge originals. Allow confirmed cleanup after verified development and confirmed deletion of developed photos or rolls. Keep failed sources recoverable.
- Batch development must be resumable or safely restartable without corrupting the roll.

## 5. Engineering workflow

Before coding:
1. Inspect the existing repository and package configuration.
2. Read all relevant product docs.
3. Identify platform constraints and unsupported capabilities.
4. Propose a plan with files to create/change and tests to add.
5. Ask for approval when a decision changes scope, UX, data model, or platform strategy.

While coding:
- Prefer small, reviewable changes.
- Use TypeScript strict mode if the project uses TypeScript.
- Keep camera profiles, film profiles, UI, capture adapters, rendering, and persistence separate.
- Avoid unnecessary dependencies.
- Add tests for state transitions, roll limits, persistence, and rendering profile selection.
- Handle permissions denied, camera unavailable, storage full, app backgrounding, and interrupted development.
- Do not store large image blobs in `localStorage`.
- Never put secrets or private keys in client code.

After coding:
- Run relevant tests, lint, type checks, and build.
- Report exactly what changed, what was tested, and what remains unresolved.
- Do not claim tests passed unless they were run.

## 6. Suggested architecture (not a mandate)

Use the approved web stack and staged module boundaries in `docs/TECHNICAL_ARCHITECTURE.md`. Follow `docs/IMPLEMENTATION_ROADMAP.md`. Report and wait for approval after each phase. Git is deferred. Use English for project files and UI, Indonesian for collaboration.

Prefer a working vertical slice over a large speculative architecture. Keep platform-specific camera and storage code behind interfaces.

Use one unfinished roll. Do not change camera or stock after the first save until development completes or the user explicitly accepts partial recovery. Keep the 30-second minimum and watermark only exported/shared developed copies. Consult the decision log before any recovery exception.

## 7. Definition of done

A task is not done merely because the UI renders. Verify:
- The behavior matches the relevant product requirement.
- Loading, error, empty, permission, and recovery states are covered.
- Data survives expected app lifecycle events.
- No out-of-scope product behavior was introduced.
- Tests and build checks were run and reported.
