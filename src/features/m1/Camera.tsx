import { useState } from "react";
import { useRollCamera, type CameraProps } from "../../shared/useRollCamera";
import { BodyControl } from "../../shared/BodyControl";
import { capacity, m1Preparation } from "../../domain/roll";
import { films } from "../../profiles/registry";
import { Rear, Top, Base } from "./Angles";
import { Front } from "./Front";
import { OpenBack } from "./OpenBack";
import { instruction, points, type Part, type View } from "./mechanics";
import s from "./Camera.module.css";

export function Camera(props: CameraProps) {
  const { roll, archive, change } = props;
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
  } = useRollCamera(props, () => setAngle("Rear"));
  const step = instruction(roll);
  const view = step ? points[step.part][0] : angle;
  const composing = !step && finder;
  const sun = session.weather === "sun";
  const weather = sun ? "Sun" : "Cloud";
  const counter = Math.min(capacity, saved + (advance ? 0 : 1));
  const showCounter =
    status === "shooting" || status === "empty" || status === "full";
  function control(part: Part, label: string, perform: () => void) {
    const [, x, y] = points[part];
    return (
      <BodyControl
        key={part}
        className={s.control}
        disabled={disabled}
        label={label}
        x={part === "ring" && sun ? 38.6 : x}
        y={y}
        perform={perform}
        motion={
          part === "wheel" ? "slide" : part === "turn" ? "turn" : undefined
        }
      />
    );
  }
  const turnRing = () =>
    void move({ type: "weather", value: sun ? "cloud" : "sun" });
  const shootLabel = live ? "Take photo" : "Start camera";
  const release = live ? shoot : activate;
  const primary =
    step?.label ??
    (advance
      ? "Advance film"
      : composing || view === "Top"
        ? shootLabel
        : "Viewfinder");
  function perform() {
    if (step) void move(step.action);
    else if (advance) advanceFilm();
    else if (composing || view === "Top") release();
    else activate();
  }
  const title =
    status === "loading"
      ? "Load film · " + (session.loadingStep + 1) + "/" + m1Preparation.length
      : step
        ? step.label
        : advance
          ? "Advance required"
          : composing
            ? "Viewfinder"
            : "Ready";
  return (
    <main className={s.camera}>
      <header>
        <strong>Fujica M1</strong>
        <span>{films[roll.film].name}</span>
        <span>
          Roll {String(roll.number).padStart(3, "0")} · {saved} / {capacity}{" "}
          saved
        </span>
      </header>
      <div className={s.layout} inert={!!prompt}>
        <section className={s.stage}>
          <div
            hidden={!composing}
            className={s.finder}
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
          {!composing && (
            <div className={s.body} data-angle={view}>
              {view === "Rear" ? (
                <Rear />
              ) : view === "Top" ? (
                <Top
                  raised={!!session.crankRaised}
                  sun={sun}
                  progress={session.rewindProgress}
                  count={showCounter ? counter : undefined}
                />
              ) : view === "Base" ? (
                <Base />
              ) : view === "Open" ? (
                <OpenBack roll={roll} />
              ) : (
                <Front />
              )}
              {step ? (
                control(step.part, step.label, perform)
              ) : (
                <>
                  {view === "Rear" && control("finder", "Viewfinder", activate)}
                  {view === "Rear" &&
                    risky &&
                    control("latch", "Open back", door)}
                  {view === "Rear" &&
                    advance &&
                    control("wheel", "Advance film", advanceFilm)}
                  {view === "Top" &&
                    ready &&
                    control("press", shootLabel, release)}
                  {view === "Top" &&
                    control("ring", "Turn weather ring", turnRing)}
                </>
              )}
            </div>
          )}
          {composing && !live && (
            <p className={s.message} role="status">
              {cam.opening ? "Opening camera…" : cam.error || "Camera paused"}
            </p>
          )}
        </section>
        <aside>
          <h1>{title}</h1>
          <p>
            {step?.hint ??
              (composing
                ? live
                  ? cam.device?.focus +
                    " · " +
                    (cam.device?.camera
                      ? "Still capture"
                      : "Video · lower quality")
                  : "Camera access is needed to shoot."
                : view === "Top"
                  ? "Weather changes the print only. External flash unavailable."
                  : advance
                    ? "Slide the rear wheel right."
                    : "Tap the eyepiece to compose. First shot locks the roll.")}
          </p>
          {step?.part === "turn" && (
            <progress
              value={session.rewindProgress}
              max="1"
              aria-label="Rewind progress"
            />
          )}
          {notice && <p role="status">{notice}</p>}
          {low && (
            <p role="alert">Low storage. Check Settings before shooting.</p>
          )}
          {!composing && cam.error && <p role="alert">{cam.error}</p>}
          {blocked ? (
            <a href="/">Reload Rolla</a>
          ) : (
            <>
              <button
                className={s.primary}
                onClick={perform}
                disabled={disabled}
              >
                {busy || primary}
              </button>
              {!step && (
                <>
                  <button
                    disabled={disabled}
                    onClick={turnRing}
                    aria-label="Turn weather ring"
                  >
                    {sun ? "☀" : "☁"} {weather} · simulated
                  </button>
                  {composing ? (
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
                  ) : (
                    <>
                      <div className={s.views}>
                        {(["Rear", "Top", "Front"] as const).map((v) => (
                          <button
                            key={v}
                            disabled={disabled}
                            aria-pressed={v === view}
                            onClick={() => setAngle(v)}
                          >
                            {v}
                          </button>
                        ))}
                      </div>
                      {live && (
                        <button disabled={disabled} onClick={cam.stop}>
                          Stop camera
                        </button>
                      )}
                      {status === "shooting" && (
                        <button
                          disabled={disabled}
                          onClick={() => ask("finish")}
                        >
                          Finish early
                        </button>
                      )}
                    </>
                  )}
                </>
              )}
              {!composing && (
                <>
                  {editable && (
                    <button disabled={disabled} onClick={change}>
                      Change selection
                    </button>
                  )}
                  {risky && (
                    <button disabled={disabled} onClick={door}>
                      Open back
                    </button>
                  )}
                  <button disabled={disabled} onClick={archive}>
                    Archive &amp; settings
                  </button>
                </>
              )}
            </>
          )}
        </aside>
      </div>
      {prompt && (
        <div className={s.shade}>
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="m1warning"
            onKeyDown={(e) => {
              if (e.key === "Escape") ask(null);
            }}
          >
            <h2 id="m1warning">
              {prompt === "door"
                ? "Expose film to light?"
                : "Finish this roll?"}
            </h2>
            <p>
              {prompt === "door"
                ? "Opening the back may cause simulated light leaks. This warning appears once per roll."
                : "You’ll lose " +
                  (capacity - saved) +
                  " unused frames. Rewind before removing the film."}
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
