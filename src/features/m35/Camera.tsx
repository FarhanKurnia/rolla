import { useState } from "react";
import { capacity, preparation } from "../../domain/roll";
import { films } from "../../profiles/registry";
import { useRollCamera, type CameraProps } from "../../shared/useRollCamera";
import { Body, type View } from "./Body";
import { Target } from "./Target";
import { instruction, targets, type Part } from "./mechanics";
import s from "./Camera.module.css";
export function Camera(props: CameraProps) {
  const { roll, change, archive } = props;
  const [angle, setAngle] = useState<View>("Rear");
  const {
    cam,
    low,
    finder,
    setFinder,
    notice,
    prompt,
    ask,
    busy,
    blocked,
    session,
    saved,
    status,
    ready,
    advance,
    live,
    editable,
    risky,
    disabled,
    move,
    activate,
    shoot,
    door,
    openBack,
    advanceFilm,
    toggle,
  } = useRollCamera(props, () => setAngle("Rear"));
  const step = instruction(roll);
  const view = step ? targets[step.part][0] : angle;
  const shooting = !step && (ready || advance);
  const film = films[roll.film];
  const useFinder = finder && shooting;
  const lighting = cam.device?.light;
  const canLight = live && lighting !== "Unavailable";
  const lightLabel = canLight
    ? lighting + (cam.lit ? " on" : " off")
    : "Light unavailable";

  const shutter = live ? shoot : activate;
  const shutterText = live ? "Take photo" : "Start camera";
  const primary =
    step?.label ??
    (advance
      ? "Advance film"
      : view === "Top"
        ? shutterText
        : view === "Front" && canLight
          ? lightLabel
          : "Viewfinder");
  function perform() {
    if (step) void move(step.action);
    else if (advance) advanceFilm();
    else if (view === "Top") shutter();
    else if (view === "Front" && canLight) toggle();
    else activate();
  }
  function target(part: Part, label: string, action: () => void) {
    return (
      <Target
        key={part}
        part={part}
        label={label}
        perform={action}
        disabled={disabled}
      />
    );
  }
  const title =
    status === "loading"
      ? "Load film · " + (session.loadingStep + 1) + "/" + preparation.length
      : step
        ? "Film transport"
        : advance
          ? "Advance required"
          : "Ready";
  const hint =
    step?.hint ??
    (advance
      ? "Slide the wheel right before the next photo."
      : view === "Front"
        ? live
          ? lightLabel
          : "Start the camera to check lighting."
        : view === "Top"
          ? "Counter and shutter · simulated fixed exposure."
          : "Open the finder to frame your shot.");
  return (
    <main className={s.camera}>
      <header>
        <strong>Kodak M35</strong>
        <span>{film.name}</span>
        <span>
          Roll {String(roll.number).padStart(3, "0")} · {saved} / {capacity}{" "}
          saved
        </span>
      </header>
      <div className={s.work} inert={!!prompt}>
        <div className={s.stage}>
          <div
            hidden={!live && !cam.opening}
            style={{ opacity: useFinder ? 1 : 0, pointerEvents: "none" }}
            className={s.frame}
            data-portrait={cam.portrait}
          >
            <video
              ref={cam.video}
              playsInline
              muted
              autoPlay
              onResize={cam.resize}
            />
          </div>
          {!useFinder && (
            <div className={s.body} data-view={view}>
              <Body view={view} roll={roll} lit={cam.lit} />
              {step ? (
                target(step.part, step.label, perform)
              ) : (
                <>
                  {view === "Rear" && target("finder", "Viewfinder", activate)}
                  {view === "Rear" &&
                    advance &&
                    target("advance", "Advance film", advanceFilm)}
                  {view === "Top" &&
                    ready &&
                    target("shutter", shutterText, shutter)}
                  {view === "Front" &&
                    canLight &&
                    target("light", lightLabel, toggle)}
                  {view === "Rear" &&
                    risky &&
                    target("latch", "Open back", door)}
                </>
              )}
            </div>
          )}
          {useFinder && !live && (
            <p className={s.feedback} role="status">
              {cam.opening ? "Opening camera…" : cam.error || "Camera paused"}
            </p>
          )}
          {busy === "Saving photo…" && (
            <span className={s.feedback}>Saving photo…</span>
          )}
        </div>
        <aside>
          <h1>{useFinder ? "Viewfinder" : title}</h1>
          <p>
            {useFinder
              ? live
                ? cam.device?.focus +
                  " · " +
                  (cam.device?.camera
                    ? "Still capture"
                    : "Video · lower quality")
                : "Camera access is needed to shoot."
              : hint}
          </p>
          {cam.error && !useFinder && <p role="alert">{cam.error}</p>}
          {useFinder && live && saved === 0 && (
            <small>First shot locks this roll until development.</small>
          )}
          {low && (
            <p role="alert">Low storage. Check Settings before shooting.</p>
          )}
          {notice && <p role="status">{notice}</p>}
          {blocked ? (
            <a href="/">Reload Rolla</a>
          ) : useFinder ? (
            <>
              {!live ? (
                <button disabled={disabled} onClick={activate}>
                  Start camera
                </button>
              ) : (
                <>
                  <button
                    className={advance ? s.primary : s.shutter}
                    disabled={disabled}
                    onClick={advance ? advanceFilm : shoot}
                  >
                    {advance ? "Advance film" : busy || "Take photo"}
                  </button>
                  <button disabled={disabled || !canLight} onClick={toggle}>
                    {lightLabel}
                  </button>
                </>
              )}
              <button
                disabled={!!busy}
                onClick={() => {
                  if (!live) cam.stop();
                  setFinder(false);
                  setAngle("Rear");
                }}
              >
                Camera body
              </button>
            </>
          ) : (
            <>
              <button
                disabled={disabled}
                className={s.primary}
                onClick={perform}
              >
                {busy || primary}
              </button>
              {status === "rewinding" && step?.part === "turn" && (
                <progress
                  value={session.rewindProgress}
                  max={1}
                  aria-label="Rewind progress"
                />
              )}
              {shooting && (
                <div className={s.angles}>
                  {(["Rear", "Top", "Front"] as const).map((v) => (
                    <button
                      key={v}
                      aria-pressed={v === view}
                      onClick={() => setAngle(v)}
                      disabled={disabled}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              )}
              {live && (
                <button onClick={cam.stop} disabled={disabled}>
                  Stop camera
                </button>
              )}
              {editable && (
                <button disabled={disabled} onClick={change}>
                  Change selection
                </button>
              )}
              {status === "shooting" && !session.doorOpen && (
                <button disabled={disabled} onClick={() => ask("finish")}>
                  Finish early
                </button>
              )}
              <button disabled={disabled} onClick={archive}>
                Archive &amp; settings
              </button>
              {risky && (
                <button disabled={disabled} onClick={door}>
                  Open back
                </button>
              )}
            </>
          )}
        </aside>
      </div>
      {prompt && (
        <div className={s.overlay}>
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="warning"
            onKeyDown={(e) => {
              if (e.key === "Escape") ask(null);
            }}
          >
            <h2 id="warning">
              {prompt === "door"
                ? "Expose film to light?"
                : "Finish this roll?"}
            </h2>
            <p>
              {prompt === "door"
                ? "Opening the back may cause simulated light leaks. Further openings on this roll won’t show this warning."
                : `You’ll lose ${capacity - saved} unused frames. Rewind the film and remove the cartridge to continue.`}
            </p>
            <button autoFocus onClick={() => ask(null)}>
              Cancel
            </button>
            <button
              className={s.primary}
              onClick={() => {
                ask(null);
                if (prompt === "door") openBack();
                else void move({ type: "finishConfirmed" });
              }}
            >
              {prompt === "door" ? "Open anyway" : "Confirm finish"}
            </button>
          </section>
        </div>
      )}
    </main>
  );
}
