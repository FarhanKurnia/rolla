import { useEffect, useRef, useState } from "react";
import type { Rolls } from "../../application/rolls";
import type { Roll } from "../../domain/roll";
import { label, available } from "../../application/library";
import { removable, cleanup } from "../../application/removal";
import { canShare, download } from "../../platform/copies";
import { prepare, type ExportOptions } from "../../application/export";
import { pack } from "../../platform/exportFiles";
import { bytes } from "./Settings";
import s from "./Library.module.css";
const options: ExportOptions = { date: "capture", maxBytes: 64 * 1024 * 1024 };
export type Operation = {
  kind: "export" | "delete" | "cleanup";
  frames: number[];
};
type Props = {
  operation: Operation;
  service: Rolls;
  roll: Roll;
  cancel: () => void;
  done: (roll: Roll, message: string) => void;
};

export function Delivery({
  files,
  maxBytes,
}: {
  files: File[];
  maxBytes: number;
}) {
  const [archives, show] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, fail] = useState("");
  const cancel = useRef<AbortController | null>(null);
  useEffect(() => () => cancel.current?.abort(), []);
  async function zip() {
    const controller = new AbortController();
    cancel.current = controller;
    fail("");
    setBusy(true);
    try {
      show(await pack(files, maxBytes, controller.signal));
    } catch (e) {
      if (!controller.signal.aborted)
        fail(
          e instanceof Error
            ? e.message
            : "ZIP unavailable. Save individual JPEGs.",
        );
    } finally {
      setBusy(false);
    }
  }
  async function share() {
    setBusy(true);
    fail("");
    try {
      await navigator.share({ files });
    } catch (e) {
      if ((e as Error)?.name !== "AbortError")
        fail("Sharing unavailable. Download the files instead.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      {canShare(files) ? (
        <button
          className={s.primary}
          disabled={busy}
          onClick={() => void share()}
        >
          Share photos
        </button>
      ) : (
        <p>
          Native sharing is unavailable for this selection. Download a copy
          below.
        </p>
      )}
      {files.length > 1 && !archives.length && (
        <button
          className={s.primary}
          disabled={busy}
          onClick={() => void zip()}
        >
          Prepare ZIP
        </button>
      )}
      {archives.map((file) => (
        <button
          className={s.primary}
          key={file.name}
          onClick={() => download(file)}
        >
          Save {file.name} · {bytes(file.size)}
        </button>
      ))}
      {files.map((file) => (
        <button
          className={s.primary}
          key={file.name}
          disabled={busy}
          onClick={() => download(file)}
        >
          Save {file.name} · {bytes(file.size)}
        </button>
      ))}
      {error && <p role="alert">{error}</p>}
    </>
  );
}

export function PrepareExport({
  service,
  roll,
  frames,
  options,
}: {
  service: Rolls;
  roll: Roll;
  frames: number[];
  options: ExportOptions;
}) {
  const [files, setFiles] = useState<File[]>([]);
  const [count, progress] = useState(0);
  const [error, fail] = useState(false);
  const [attempt, retry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    prepare(service, roll, frames, options, controller.signal, progress)
      .then(setFiles)
      .catch(() => {
        if (!controller.signal.aborted) fail(true);
      });
    return () => controller.abort();
  }, [service, roll, frames, options, attempt]);
  return (
    <>
      <p>
        {frames.length} full-size JPEG {frames.length === 1 ? "copy" : "copies"}{" "}
        · Capture time stamp · Shot on Rolla
      </p>
      {frames.length > 1 && (
        <p>ZIP files are split into parts up to 64 MiB each.</p>
      )}
      <p>
        Includes capture time and simulation details without location. Other
        apps may remove metadata.
      </p>
      {error ? (
        <>
          <p role="alert">
            Export failed. Check space and photo availability. Your library is
            unchanged.
          </p>
          <button
            onClick={() => {
              fail(false);
              progress(0);
              retry(attempt + 1);
            }}
          >
            Retry
          </button>
        </>
      ) : files.length ? (
        <Delivery files={files} maxBytes={options.maxBytes} />
      ) : (
        <>
          <p role="status">
            Preparing {count} / {frames.length}
          </p>
          <progress value={count} max={frames.length} />
        </>
      )}
    </>
  );
}

export function Actions({ service, roll, operation, cancel, done }: Props) {
  const { kind, frames } = operation;
  const [busy, setBusy] = useState(false);
  const [error, fail] = useState("");
  const [originals, load] = useState<number[]>();
  useEffect(() => {
    removable(service, roll, frames)
      .then(load)
      .catch(() => fail("Couldn’t check originals. Reload your archive."));
  }, [service, roll, frames]);
  async function confirm() {
    if (
      !originals ||
      busy ||
      kind === "export" ||
      (kind === "cleanup" && !originals.length)
    )
      return;
    setBusy(true);
    try {
      const { updated, pending } = await cleanup(
        service,
        roll,
        kind === "delete" ? frames : originals,
        kind,
      );
      done(
        updated,
        pending
          ? "File cleanup pending. Reopen Rolla to finish."
          : kind === "delete"
            ? "Selected photos deleted."
            : "Originals removed. Developed photos kept.",
      );
    } catch {
      fail("Couldn’t verify the selection. Reload the archive and try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className={s.page}>
      <header>
        <button disabled={busy} onClick={cancel}>
          ← Cancel
        </button>
        <strong>{label(roll)}</strong>
      </header>
      <h1>
        {kind === "cleanup"
          ? "Manage originals"
          : kind === "export"
            ? "Export"
            : "Delete photos"}
      </h1>
      {kind === "export" && (
        <PrepareExport
          service={service}
          roll={roll}
          frames={frames}
          options={options}
        />
      )}
      {kind === "delete" &&
        (!originals ? (
          <p>Checking files…</p>
        ) : (
          <>
            <p>
              Frames {frames.join(", ")} · {label(roll)}
            </p>
            <p>
              This permanently deletes {frames.length} developed{" "}
              {frames.length === 1 ? "photo" : "photos"}, their thumbnails and{" "}
              {originals.length} remaining original{" "}
              {originals.length === 1 ? "file" : "files"}.
            </p>
            {frames.length === available(roll).length && (
              <p>
                This roll will disappear from your archive. Its number stays
                reserved.
              </p>
            )}
            {!!roll.job?.failed?.length && (
              <p>
                Failed frames and their sources stay available in Settings for
                recovery.
              </p>
            )}
            <p>
              This cannot be undone. Export a copy first if you want to keep
              these photos.
            </p>
            <button
              disabled={busy}
              className={s.danger}
              onClick={() => void confirm()}
            >
              Delete permanently
            </button>
          </>
        ))}
      {kind === "cleanup" &&
        (!originals ? (
          <p>Checking files…</p>
        ) : !originals.length ? (
          <p>No eligible originals remain.</p>
        ) : (
          <>
            <p>
              Permanently remove {originals.length} original files for frames{" "}
              {originals.join(", ")}? Developed photos and thumbnails stay in
              your archive. Failed frames are excluded.
            </p>
            <p>This cannot be undone. There is no cloud backup.</p>
            <button
              disabled={busy}
              className={s.danger}
              onClick={() => void confirm()}
            >
              Remove originals permanently
            </button>
          </>
        ))}
      {error && <p role="alert">{error}</p>}
    </main>
  );
}
