import { Opening } from "../../shared/Opening";
import { lazy, Suspense, useState, useRef, useEffect } from "react";
import { Link } from "react-router";
import { Rolls } from "../../application/rolls";
import type { Roll } from "../../domain/roll";
import { cameras, type CameraId, type FilmId } from "../../profiles/registry";
import { CameraChoices, FilmChoices } from "./Choices";
import { Welcome, Guide, Disclosure, Summary } from "./Steps";
import s from "./Setup.module.css";

const Library = lazy(async () => ({
  default: (await import("../library/Library")).Library,
}));
const Lab = lazy(async () => ({
  default: (await import("../darkroom/Lab")).Lab,
}));
const Olympus = lazy(async () => ({
  default: (await import("../olympus/Camera")).Camera,
}));
const M1 = lazy(async () => ({
  default: (await import("../m1/Camera")).Camera,
}));
const M35 = lazy(async () => ({
  default: (await import("../m35/Camera")).Camera,
}));
const titles = {
  welcome: "Rolla",
  guide: "How it works",
  storage: "Stored here",
  camera: "Choose a camera",
  film: "Choose film",
  review: "Review roll",
  overview: "Roll",
};
type Step = keyof typeof titles;
const labels: Record<Step, string> = {
  welcome: "Get started",
  guide: "Continue",
  storage: "Choose a camera",
  camera: "Choose film",
  film: "Review roll",
  review: "Load film",
  overview: "Change selection",
};

function Arrow() {
  return (
    <svg
      aria-hidden="true"
      width="28"
      height="24"
      viewBox="0 0 28 24"
      fill="none"
    >
      <path
        d="M2 12h23m-9-9 9 9-9 9"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function Retry({ message }: { message: string }) {
  return (
    <div role="alert" className={s.error}>
      {message} <a href="/">Reload Rolla</a>
    </div>
  );
}

export function Setup() {
  const [library, setLibrary] = useState<{
    service: Rolls;
    active: Roll | undefined;
    seen: boolean;
    interrupted: boolean;
  }>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let cancelled = false;
    let connection: Rolls | undefined;
    async function load() {
      const { service, recovery } = await Rolls.open();
      if (cancelled) {
        service.db.close();
        return;
      }
      connection = service;
      const [active, settings] = await Promise.all([
        service.latest(),
        service.db.settings.get("onboarding"),
      ]);
      if (!cancelled)
        setLibrary({
          service,
          active,
          seen: !!settings?.acknowledged,
          interrupted: recovery.some((item) => item.result === "incomplete"),
        });
    }
    load().catch(() => {
      if (!cancelled) setFailed(true);
    });
    return () => {
      cancelled = true;
      connection?.db.close();
    };
  }, []);
  if (failed)
    return (
      <main className={s.shell}>
        <Retry message="Couldn’t open the local library. Check browser storage and close other Rolla tabs before retrying." />
      </main>
    );
  if (!library) return <Opening />;
  return <Flow {...library} />;
}

function Flow({
  service,
  active,
  seen,
  interrupted,
}: {
  service: Rolls;
  active: Roll | undefined;
  seen: boolean;
  interrupted: boolean;
}) {
  const [roll, setRoll] = useState(active);
  const [browsing, browse] = useState(false);
  const [step, setStep] = useState<Step>(
    active ? "overview" : seen ? "camera" : "welcome",
  );
  const [camera, setCamera] = useState<CameraId>(active?.camera ?? "kodak-m35");
  const [film, setFilm] = useState<FilmId>(active?.film ?? "gold-200");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    document.documentElement.scrollTop = 0;
  }, [step]);

  const previous: Partial<Record<Step, Step>> = {
    guide: "welcome",
    storage: "guide",
    camera: roll ? "overview" : "storage",
    film: "camera",
    review: "film",
  };
  const back = previous[step];
  const go = (next: Step) => {
    setError("");
    setStep(next);
  };

  async function next() {
    if (busy) return;
    setBusy(true);
    try {
      switch (step) {
        case "welcome":
          go("guide");
          break;
        case "guide":
          go("storage");
          break;
        case "storage":
          await service.db.settings.put({
            key: "onboarding",
            acknowledged: true,
          });
          go("camera");
          break;
        case "overview":
          if (roll) {
            setCamera(roll.camera);
            setFilm(roll.film);
          }
          go("camera");
          break;
        case "camera":
          go("film");
          break;
        case "film":
          go("review");
          break;
        case "review": {
          const saved = roll
            ? await service.change(roll, { type: "select", camera, film })
            : await service.start(camera, film);
          setRoll(saved);
          go("overview");
          break;
        }
      }
    } catch {
      setError(
        "Couldn’t save. Check browser storage or reload to see changes from another tab.",
      );
    } finally {
      setBusy(false);
    }
  }
  const revealed = step === "overview" && roll?.revealedAt !== undefined;
  if (browsing || revealed) {
    return (
      <Suspense fallback={<p role="status">Opening archive…</p>}>
        <Library
          service={service}
          initial={revealed && !browsing ? roll : undefined}
          close={() => browse(false)}
          resume={!revealed}
          next={() => {
            browse(false);
            setRoll(undefined);
            setFilm("gold-200");
            go("camera");
          }}
        />
      </Suspense>
    );
  }
  if (
    step === "overview" &&
    roll &&
    [
      "closed",
      "developing",
      "development_failed",
      "developed",
      "partially_developed",
    ].includes(roll.status)
  ) {
    return (
      <Suspense fallback={<p role="status">Opening lab…</p>}>
        <Lab
          service={service}
          roll={roll}
          update={setRoll}
          archive={() => browse(true)}
        />
      </Suspense>
    );
  }
  if (
    step === "overview" &&
    roll &&
    [
      "loading",
      "empty",
      "shooting",
      "early_finish",
      "full",
      "rewinding",
    ].includes(roll.status)
  ) {
    const ActiveCamera =
      roll.camera === "fujica-m1"
        ? M1
        : roll.camera === "olympus-mju-ii"
          ? Olympus
          : M35;
    return (
      <Suspense fallback={<p role="status">Opening camera…</p>}>
        <ActiveCamera
          service={service}
          roll={roll}
          update={setRoll}
          change={() => void next()}
          archive={() => browse(true)}
          interrupted={interrupted}
        />
      </Suspense>
    );
  }
  const welcome = step === "welcome";
  const picker = step === "camera" || step === "film";
  const editable = roll?.status === "empty" || roll?.status === "loading";
  return (
    <main className={s.shell}>
      {!welcome && (
        <header>
          {back ? (
            <button aria-label="Back" onClick={() => go(back)} disabled={busy}>
              <Arrow />
            </button>
          ) : (
            <span />
          )}
          {picker ? (
            <span className={s.count}>
              {step === "camera" ? "01" : "02"} / 02
            </span>
          ) : (
            <span className={s.brand}>
              Rolla<b>.</b>
            </span>
          )}
        </header>
      )}
      <h1
        aria-label={welcome ? "Rolla." : undefined}
        ref={heading}
        tabIndex={-1}
        className={welcome ? s.logo : picker ? s.picker : undefined}
      >
        {titles[step]}
        {welcome && <b>.</b>}
        {step === "overview" &&
          roll &&
          " " + String(roll.number).padStart(3, "0")}
      </h1>
      {interrupted && step === "overview" && (
        <p role="alert">
          The interrupted shot was incomplete. No frame was used.
        </p>
      )}
      {step === "welcome" && <Welcome />}
      {step === "guide" && <Guide />}
      {step === "storage" && <Disclosure />}
      {step === "camera" && (
        <CameraChoices camera={camera} choose={setCamera} />
      )}
      {step === "film" && (
        <>
          <p className={s.count}>{cameras[camera].name} / 35 mm</p>
          <FilmChoices film={film} choose={setFilm} />
          <p className={s.count}>36 exposures</p>
        </>
      )}
      {step === "review" && <Summary camera={camera} film={film} />}
      {step === "overview" && roll && (
        <Summary camera={roll.camera} film={roll.film} roll={roll} />
      )}
      <footer>
        {error && <Retry message={error} />}
        {(step === "camera" || step === "overview") && (
          <button type="button" onClick={() => browse(true)}>
            Archive & settings
          </button>
        )}
        {step === "overview" && (
          <Link to="/camera-test">Open camera test ↗</Link>
        )}
        {(step !== "overview" || editable) && (
          <button className={s.action} disabled={busy} onClick={next}>
            {busy ? "Saving…" : labels[step]}
            <Arrow />
          </button>
        )}
      </footer>
    </main>
  );
}
