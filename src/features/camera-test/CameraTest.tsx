import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import {
  capture,
  describeError,
  imageSize,
  inspect,
  openCamera,
  release,
  stillCamera,
  type Report,
} from "../../platform/camera";
import { sampleStore, type Sample } from "../../platform/sampleStore";
import styles from "./CameraTest.module.css";

function orientation() {
  return (
    screen.orientation?.type ??
    (window.innerWidth > window.innerHeight
      ? "Landscape viewport"
      : "Portrait viewport")
  );
}

function download(report: Report) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(report, null, 2)], { type: "application/json" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = "Rolla-camera-report.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

// Exercise JPEG downloads without exposing any captured pixels or EXIF.
function exportTestCard() {
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 800;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");
  ctx.fillStyle = "#11110f";
  ctx.fillRect(0, 0, 1200, 800);
  ctx.fillStyle = "#e6b82e";
  ctx.font = "bold 92px sans-serif";
  ctx.fillText("Rolla / JPEG test", 60, 400);
  ctx.fillStyle = "#f3f0e7";
  ctx.font = "20px sans-serif";
  ctx.textAlign = "right";
  ctx.fillText("Shot on Rolla", 1176, 776);
  const link = document.createElement("a");
  link.href = canvas.toDataURL("image/jpeg", 0.95);
  link.download = "Rolla-test-card.jpg";
  link.click();
}

export function CameraTest() {
  const [exportStatus, setExportStatus] = useState("");
  function exportFile(action: () => void) {
    try {
      action();
      setExportStatus("Download requested. Check your browser downloads.");
    } catch {
      setExportStatus(
        "Download unavailable. Check browser permissions and retry.",
      );
    }
  }
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const still = useRef<ImageCapture | undefined>(undefined);
  const generation = useRef(0);
  const [status, setStatus] = useState("Camera off");
  const [mode, setMode] = useState<"off" | "starting" | "live">("off");
  const [sample, setSample] = useState<Sample>();
  const [busy, setBusy] = useState(true);
  const [storage, setStorage] = useState("Checking storage…");
  const [report, setReport] = useState<Report>({});
  const [angle, setAngle] = useState(orientation);
  const [forceVideo, setForceVideo] = useState(false);
  const supported =
    window.isSecureContext && !!navigator.mediaDevices?.getUserMedia;

  function stop(message: string) {
    generation.current++;
    release(stream.current);
    stream.current = null;
    still.current = undefined;
    if (video.current) video.current.srcObject = null;
    setMode("off");
    setStatus(message);
  }

  useEffect(() => {
    let active = true;
    const resize = () => setAngle(orientation());
    const pause = () => stop("Session paused. Start camera to resume.");
    const visibility = () => {
      if (document.hidden) pause();
    };
    window.addEventListener("resize", resize);
    window.addEventListener("pagehide", pause);
    document.addEventListener("visibilitychange", visibility);
    sampleStore("read")
      .then(async (saved) => {
        if (!active) return;
        setSample(saved);
        if (saved) await imageSize(saved.blob);
        if (active)
          setStorage(
            saved
              ? "Restored and decoded after opening"
              : "No test photo saved",
          );
      })
      .catch(() => {
        if (active)
          setStorage(
            "Cannot read sample. Check browser storage or delete the damaged sample.",
          );
      })
      .finally(() => {
        if (active) setBusy(false);
      });
    return () => {
      active = false;
      generation.current++;
      release(stream.current);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pagehide", pause);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, []);

  async function start() {
    const id = ++generation.current;
    setMode("starting");
    setReport({});
    setStatus("Waiting for camera access…");
    try {
      const next = await openCamera();
      if (id !== generation.current || !video.current) {
        release(next);
        return;
      }
      stream.current = next;
      const track = next.getVideoTracks()[0];
      if (!track || track.readyState === "ended") throw new Error();
      track.onended = () => {
        if (id === generation.current)
          stop("Camera disconnected. Check access and restart.");
      };
      video.current.srcObject = next;
      await video.current.play();
      if (id !== generation.current) return;
      const camera = stillCamera(track);
      still.current = camera;
      const devices = await navigator.mediaDevices
        .enumerateDevices?.()
        .catch(() => []);
      if (id !== generation.current) return;
      setReport({
        ...inspect(track),
        "Video inputs": String(
          devices?.filter((d) => d.kind === "videoinput").length ||
            "Not reported",
        ),
        "Still API": camera ? "Detected" : "Unavailable",
        "Photo flash": "Not reported",
      });
      if (id !== generation.current) return;
      setMode("live");
      setStatus("Live preview");
      const caps = await camera
        ?.getPhotoCapabilities?.()
        .catch(() => undefined);
      if (id === generation.current && caps?.fillLightMode)
        setReport((prev) => ({
          ...prev,
          "Photo flash": caps.fillLightMode?.join(", ") || "Not reported",
        }));
    } catch (error) {
      if (id === generation.current) stop(describeError(error));
    }
  }

  async function save() {
    if (!video.current || busy || mode !== "live" || sample) return;
    const id = generation.current;
    const position = orientation();
    setBusy(true);
    setStorage("Capturing test photo…");
    try {
      const result = await capture(
        video.current,
        forceVideo ? undefined : still.current,
      );
      if (id !== generation.current) {
        setStorage("Capture interrupted. Restart and retry.");
        return;
      }
      setStorage("Saving in this browser…");
      const stored = await sampleStore({
        ...result,
        orientation: position,
        savedAt: new Date().toISOString(),
      });
      setSample(stored);
      setStorage("Saved. Reload to verify recovery.");
    } catch (error) {
      setStorage(
        error instanceof DOMException && error.name === "QuotaExceededError"
          ? "Storage full. Free space and retry."
          : "Capture or save failed. Check camera and storage, then retry.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!window.confirm("Delete the local test photo permanently?")) return;
    setBusy(true);
    try {
      await sampleStore("delete");
      setSample(undefined);
      setStorage("Test photo deleted");
    } catch {
      setStorage("Delete failed. Check browser storage and retry.");
    } finally {
      setBusy(false);
    }
  }

  const details: Report = { ...report, Orientation: angle, Storage: storage };
  if (sample)
    Object.assign(details, {
      "Saved via": sample.method,
      "Saved pixels": sample.width + " × " + sample.height,
      "Image type": sample.blob.type,
      "File bytes": String(sample.blob.size),
      "At capture": sample.orientation,
      "Saved at": sample.savedAt,
    });
  return (
    <main className={styles.lab}>
      <header className="flex justify-between items-center">
        <Link to="/">← Rolla</Link>
        <span>02 / DEVICE TEST</span>
      </header>
      <h1>Camera check</h1>
      <p>
        Test one photo in this browser. It stays hidden and separate from your
        rolls. Delete it before taking another.
      </p>
      <div className={styles.preview}>
        <video aria-label="Live camera" ref={video} playsInline muted />
        {mode !== "live" && (
          <span>{mode === "starting" ? "Opening camera…" : "Camera off"}</span>
        )}
      </div>
      <p role="status">
        {!supported
          ? window.isSecureContext
            ? "Camera API unavailable. Try another browser."
            : "Open over HTTPS or localhost to enable the camera."
          : status}
      </p>
      <div className={styles.actions}>
        {mode === "off" ? (
          <button disabled={!supported} onClick={start}>
            Start camera
          </button>
        ) : (
          <button onClick={() => stop("Camera off")}>
            {mode === "starting" ? "Cancel" : "Stop camera"}
          </button>
        )}
        <button disabled={mode !== "live" || busy || !!sample} onClick={save}>
          Save test photo
        </button>
      </div>
      <label>
        <input
          type="checkbox"
          checked={forceVideo}
          disabled={busy}
          onChange={(e) => setForceVideo(e.target.checked)}
        />{" "}
        Force video frame
      </label>
      <p>
        Video fallback may lower resolution. The result below shows the actual
        capture method.
      </p>
      <h2>Device report</h2>
      <p>Reported modes do not confirm focus lock or flash operation.</p>
      <dl aria-live="polite">
        {Object.entries(details).map(([key, value]) => (
          <div key={key}>
            <dt>{key}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <div className={styles.actions}>
        <button onClick={() => exportFile(() => download(details))}>
          Export report
        </button>
        <button onClick={() => exportFile(exportTestCard)}>
          Export test JPEG
        </button>
        {sample && (
          <button disabled={busy} onClick={remove}>
            Delete test photo
          </button>
        )}
      </div>
      <p>
        The JSON report and generated JPEG test card exclude your photo and
        device ID.
      </p>
      <p role="status">{exportStatus}</p>
    </main>
  );
}
