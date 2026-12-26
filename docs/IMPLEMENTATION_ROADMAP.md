# Rolla implementation roadmap

Phase 11 local beta includes Fujica M1 and Olympus mju-II. The owner confirmed the iPhone Olympus trial and authorized Phase 12 locally. Offline release checks are tracked in [testing](TESTING_STRATEGY.md). Review each camera before enabling its controls. Phase 2 physical-device evidence pending. Present the scope, files, dependencies and tests before each phase. Report changes, evidence, limitations and pending decisions at the end, then wait for approval. Git initialization is deferred even in Phase 1. Do not deploy without authorization.

| Phase | Work and likely paths | Exit evidence |
|---|---|---|
| 0 | Align AGENTS.md, README.md and docs/ with nine planning sessions | Trace decisions, verify links and scope, record unresolved items. Documentation only |
| 1 | Minimal npm, React, strict TypeScript, Vite, styling, src/app/, lint, formatting and test configuration | App shell runs, type checks, lint, smoke test and production build pass |
| 2 | src/platform/ camera, permissions, orientation, lifecycle, storage probe and export trial | Record actual iPhone Safari capabilities over HTTPS, fallback quality, persistence after restart and Android evidence when available |
| 3 | src/domain/, profiles/, persistence/ and application/ | Test transitions, uniqueness, 36-frame limit, interrupted writes, competing tabs and migration |
| 4 | src/shared/ and utility features | Review accessible English onboarding, selection, roll overview, navigation and permission states |
| 5 | Kodak M35 reference and layered assets | Compare perspectives, materials and touch targets with evidence. Obtain visual approval before final controls |
| 6 | M35 camera experience and capture orchestration | Load, capture, resume with advance due, record risky opening, finish early or at 36 and rewind safely |
| 7 | src/rendering/, Gold 200 profile and fixtures | Calibrated reproducible output, low-light, texture, leak and memory checks with intact originals |
| 8 | Development coordinator, darkroom and reveal features | Verify one second per photo, interruption, partial failure, envelope and contact sheet |
| 9 | Archive, detail, storage, settings and export | Test confirmed deletion, retention, metadata and watermarked single, selected and full-roll exports. Alpha with M35 and Gold |
| 10 | Remaining five film profiles | Calibrate and blind-test six distinguishable stocks with versioned fixtures |
| 11 | Fujica M1 and Olympus mju-II assets, sessions and interactions | Validate each reference before controls, review each body, exercise 18 combinations. Beta |
| 12 | Offline readiness, updates, release QA, privacy and rights | Verify P0 on physical Android and iPhone, complete regression and production build. MVP readiness review |

Start recovery and offline checks as soon as the relevant modules exist. Resolve [open questions](DECISIONS_AND_OPEN_QUESTIONS.md) before dependent changes. See [test strategy](TESTING_STRATEGY.md).
