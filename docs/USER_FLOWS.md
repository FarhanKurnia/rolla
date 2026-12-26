# Rolla user flows

## Launch and return

Read local metadata and reconcile interrupted operations before routing. New user → welcome → how it works → browser storage disclosure → selection. No camera permission during onboarding. Resume an unfinished development or pending reveal before selection. Otherwise return to the active camera and saved mechanical state, with Olympus cover closed on a new session. No active roll → camera selection. Keep archive and settings accessible when safe.

## Load and capture

Choose camera → choose stock → confirm → interactive loading → ready. Allow changes before first persisted photo. Request permission only when activating capture. Use [model-specific controls](CAMERA_SPECIFICATIONS.md). Show natural framing, no captured image, thumbnail or negative.

Shutter → guard against duplicate capture → acquire → validate original → commit metadata and counter → model-specific advance. On failure keep the old count, restore readiness after reconciliation and offer retry. On background release camera resources safely and restore on return.

On first risky door opening, explain exposure and allow cancellation. Confirmed opening or subsequent risky opening records a recoverable event where physically possible. No automatic deletion or instant reveal.

## Finish and development

Confirm early finish with unused frame count. Save 36 ends capture automatically. Follow manual or automatic rewind, remove film and drag cartridge into darkroom. Lock switching until completion. No routine abandonment of exposed rolls.

Persist start time and per-frame results. Show actual progress. If processing finishes early, show finishing. If time elapses first, continue processing. Recover on return without restarting the minimum clock. Reveal requires at least one elapsed second per saved photo and verified completion.

For persistent frame failure, retry and explain the missing frames. Allow explicit partial completion with successful photos only. Preserve failed sources and numbering. Never silently skip. If all frames fail, retain the originals and keep the roll locked for retry. Show an action to manage storage when space is insufficient.

## Reveal, archive and export

Open first-reveal envelope → contact sheet → photo detail. Later visits open the sheet directly. Show metadata, swipe and zoom. Select one, several or all developed photos. Export copies under the [rendering contract](RENDERING_ENGINE.md). Explain unavailable destinations, reduced quality or missing metadata. Cancellation or failure leaves library intact.

Confirm destructive deletion with scope and asset consequences. Offer separate cleanup of verified originals. Preserve numbering. Hide an empty roll, keeping failed sources accessible in Settings after retry. Confirmed deletion includes corresponding originals and thumbnails. Warn when estimated remaining quota is below 10% or 100 MiB. If storage was cleared, explain local limits without promising restoration. No account, server or cloud restore.
