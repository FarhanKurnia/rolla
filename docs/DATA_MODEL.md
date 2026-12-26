# Rolla domain model and local persistence

Approved logical model. Concrete schema, field encodings and migration numbers follow device trials. Use stable opaque IDs and timestamped records. Never use display names as storage keys.

| Entity | Required information |
|---|---|
| CameraProfile | ID, version, reference variant, focus/exposure, verified controls, unknowns, simulation rules, sources |
| FilmProfile | ID, version, type, nominal ISO, parameters and compatible engines |
| Roll | ID, sequential display number, camera and stock IDs and pinned versions, capacity 36, saved count, status, creation, finish, development and reveal timestamps |
| CameraSession | Roll ID, loading step, door state, readiness, advance requirement, rewind progress and physical counter or LCD, model-specific settings |
| Frame | ID, roll ID, immutable frame number, operation ID, capture timestamp, orientation, crop, available device facts, simulation settings, asset references and processing or deletion state |
| Asset | ID, kind (original, developed, thumbnail or temporary), storage key, MIME, dimensions, bytes, creation time, integrity status and optional checksum |
| LightLeakEvent | Roll, occurrence ID, film position, time, duration, available light estimate, seed, simulation version and frame impact once resolved |
| DevelopmentJob | ID, roll, engine version, queued/running/paused/failed/completed, original start time, totals, verified progress, last error, completion and partial confirmation |
| DevelopmentResult | Frame and job IDs, output asset, source reference or removal status, camera and film IDs and versions, engine version, parameters, grain seed, leak interpretation and completion time |
| Settings | Disclosure and first-risk warning state, local preferences and migration information |

## Phase 3 local implementation

The separate rolla-library Dexie database stores roll and mechanical session in one record. A frame uses the operation UUID as its stable identity. The camera-test sample database is independent. Schema v2 initializes roll revisions and adds a pending capture journal to v1. Retest on mobile before relying on these storage choices.

Phase 4 adds a settings table in schema v3. The onboarding record stores acknowledged=true after the visitor continues from the local storage disclosure. An active roll takes precedence on startup. Unconfirmed selections are transient until Load film.

Roll creation serializes the latest roll check and insertion. Mutations check the expected revision. OPFS uses an exclusive Web Lock across staging, file verification and atomic metadata publication. The pending record blocks intervening changes. On interruption, run recovery to commit a matching staged original or discard incomplete staging without incrementing the counter. If OPFS cannot be accessed, keep pending intents. Without writable OPFS or Web Locks new captures use one IndexedDB transaction including the Blob. Original reads validate size and digest.

Capture input comes from a decoder and supplies orientation, pixel crop, sensor facts when available and simulation settings. Phase 6 adds optional fields to existing records without changing the v3 indexes. The M35 session persists loadingStep, crankRaised, doorOpen, transport and rewindProgress. The roll stores warnedAboutLight. Each session opening records an ID, seed, version, saved position, transport, rewind progress and start time. Closing adds elapsed milliseconds. No ambient light value or frame damage is inferred. The device fields record available measurements separately from simulated f/10 and 1/120 s. Crop and orientation derive from the stream and decoded original. Phase 8 provides verified development and reveal. Deletion is pending. The domain consumes completion events only from trusted application services.

## Phase 8 photo lab

Schema v4 adds prints keyed by [rollId, number] to IndexedDB without rewriting the OPFS and IndexedDB originals. Each row stores the JPEG, thumbnail, recipe, timestamp and both digests. Decode before writing. Read back and check identity, versions and digests before setting verified. An interrupted write resumes verification, and verified matches skip rendering. The roll job holds the original start time, engine version, retry count and failed frame numbers. Use the roll ID as the job identity. A Web Lock coordinates processing where available. Revision checks and unique keys protect writes when a second tab races.

Completion checks persisted result numbers, verification and elapsed time. Partial completion needs at least one successful result, retry and explicit consent. With no successes keep all sources and retry. Until revealedAt is saved, block sheet reads and starting a new roll. Opening the envelope persists the reveal once. Return to the latest sheet on reload. Older rolls are available in the Phase 9 archive.

The M1 uses the existing session record with an optional weather field. On the first preparation action of a previously saved, unexposed M1 selection, normalize the old unknown transport capability to manual and initialize Cloud. Each shot records its own weather choice and simulated exposure separately from browser-reported focus. No indexed keys or stored photographs are rewritten.

## Phase 9 storage

Schema v5 adds a removals journal keyed by opaque OPFS file ID. Cleanup first checks each developed JPEG digest and decoded dimensions. A revision-checked transaction records originalRemovedAt, removes asset metadata and either removes an IndexedDB Blob or queues OPFS cleanup. Retry queued removals at library startup, treating an already absent file as complete. No automatic purge of unselected sources. Estimates separate original, print and thumbnail bytes from overall site usage. Rebuild damaged thumbnails only from verified developed images. Never expose staged or sealed results in the archive.

## Roll transitions

| From | Event | To |
|---|---|---|
| New | Claim single unfinished slot | loading |
| loading | Complete mechanical preparation | empty |
| empty | Change selection before first saved capture | loading |
| empty or shooting | Persist frame 1–35 | shooting |
| shooting | Confirm forfeiture of remaining frames | early_finish |
| shooting | Persist frame 36 | full |
| early_finish or full | Initiate model-specific transport | rewinding |
| rewinding | Complete rewind and remove cartridge | closed |
| closed | Start confirmed handover | developing |
| developing | Verified complete batch and time gate | developed |
| developing | Unresolved processing failure | development_failed |
| development_failed | Retry with pinned inputs | developing |
| development_failed | Explicitly accept verified successes after retry and time gate | partially_developed |

Only developed and partially_developed release the unfinished slot. Block capture outside empty or shooting and while mechanically unready. Active touches and live streams are transient. Persist M35 advance debt, Olympus automatic transport and recovery progress. Close Olympus cover on a new session.

## Invariants and recovery

- Unique (roll ID, frame number) and operation ID. Count committed captures, including historical deleted positions. Never renumber or reclaim frames. Track remaining library images separately.
- Guard competing tabs. Stage original, validate and finalize file, then commit frame, counter and session together. Persist operation intent so restart can reconcile a file without metadata or a missing file without inventing success. Never assume OPFS and IndexedDB transact together.
- Pin versions through retries. Use stable result keys per job and frame. Verify outputs on resume and rebuild missing thumbnails from valid developed images. Publish nothing before the reveal gate. Preserve first reveal until opened.
- A retained successful frame requires a valid developed asset. Original is required until verified success and explicit user removal. Record intentional removal separately from corruption. Never automatically purge originals. Keep failed originals available for retry or recovery-only export.
- After development, confirm individual, selected or roll deletion and show assets affected. Clean up associated files and metadata recoverably, including thumbnails. Keep historical numbering for remaining rolls and frames. Exclude failed sources from cleanup and roll deletion. Store the frame removal time and deleted frame numbers. Hide rolls with zero remaining developed photos. Keep the historical roll record for numbering and failed-frame recovery. Never store image blobs in localStorage.
- Export makes a copy. No server backup. Browser eviction can be irreversible.

## Light leak artistik

Sejak persetujuan efek artistik, perintah develop menyimpan job.printLight berisi version dan seed dalam transaksi awal. Retry mempertahankan keduanya. Cetakan terpilih menyimpan provenance.printLeak berisi versi, nomor frame, tepi, posisi, lebar, panjang, kekuatan, parameter warna hijau dan penanda aksen kuat. Catatan pembukaan pintu tetap terpisah. Pekerjaan lama tanpa printLight tidak mendapatkan tambahan ini. Tidak ada perubahan indeks, data sumber maupun foto yang sudah dicuci.
