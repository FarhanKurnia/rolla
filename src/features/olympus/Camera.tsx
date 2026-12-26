import { useEffect, useRef, useState } from "react";
import { useRollCamera, type CameraProps } from "../../shared/useRollCamera";
import { capacity, olympusPreparation } from "../../domain/roll";
import { films } from "../../profiles/registry";
import { Body, type View } from "./Body";
import { Shutter } from "./Shutter";
import { displayCount, motor } from "./transport";
import { flashOptions, sampleSpot } from "./meter";
import s from "./Camera.module.css";

const steps = [
  ["Open back", 6, 48],
  ["Insert cartridge", 38, 51],
  ["Align leader", 9, 51],
  ["Close back", 78, 50],
] as const;

export function Camera(props: CameraProps) {
  const { roll, archive, change } = props;
  const [angle, setAngle] = useState<View>("Rear");
  const [timer, setTimer] = useState(false),
    [spot, setSpot] = useState(false),
    [lightIndex, cycle] = useState(0);
  const [held, press] = useState(false),
    [seconds, tick] = useState(0);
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
    live,
    editable,
    risky,
    disabled,
    move,
    activate,
    captureShot,
    door,
    openBack,
    toggle,
  } = useRollCamera(props, () => setAngle("Rear"));
  const { doorOpen, coverClosed, loadingStep, rewindProgress } = session;
  const auto = motor(roll),
    loading = status === "loading",
    rewound = status === "rewinding" && rewindProgress === 1;
  const part = loading ? olympusPreparation[loadingStep] : undefined;
  const task = part ? steps[loadingStep] : undefined;
  const normal = !loading && !doorOpen && !auto && !rewound;
  const composing = normal && !coverClosed && finder;
  const view = doorOpen
    ? "Inside"
    : !normal
      ? "Rear"
      : coverClosed
        ? "Closed"
        : angle;
  const [opening, animate] = useState(false);
  useEffect(() => {
    if (!opening) return;
    const id = window.setTimeout(() => animate(false), 520);
    return () => window.clearTimeout(id);
  }, [opening]);
  const locked = opening || disabled || held || !!seconds;
  const film = films[roll.film],
    count = displayCount(roll);
  const attempt = useRef(-1);
  const failed = auto && !busy && attempt.current === roll.revision;
  useEffect(() => {
    if (!auto || disabled || prompt || failed) return;
    const id = window.setTimeout(() => {
      attempt.current = roll.revision;
      void move(auto);
    }, 450);
    return () => window.clearTimeout(id);
  }, [auto, disabled, prompt, failed, move, roll.revision]);

  const modes = flashOptions(cam.device);
  const torch =
    cam.device?.light === "Continuous torch" && !modes.includes("flash");
  const flash = torch
    ? undefined
    : modes[lightIndex % Math.max(1, modes.length)];
  const lightText = torch
    ? "Continuous torch · " + (cam.lit ? "on" : "off")
    : flash && (modes.length > 1 || flash !== "off")
      ? "Flash · " + (flash === "flash" ? "fill" : flash)
      : live
        ? "Flash unavailable"
        : "Check flash in finder";
  const contacts = useRef(new Map<number, string>());
  function modeButton(kind: "Flash" | "Timer", body = false) {
    const action = () => {
      if (kind === "Timer") setTimer(!timer);
      else if (torch) toggle();
      else if (modes.length > 1) cycle(lightIndex + 1);
    };
    return (
      <button
        className={body ? s.pin : undefined}
        style={
          body
            ? { left: kind === "Flash" ? "29%" : "41.5%", top: "67%" }
            : undefined
        }
        disabled={locked}
        aria-label={body ? kind + " on body" : undefined}
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          const active = contacts.current;
          active.set(e.pointerId, kind);
          if (new Set(active.values()).size === 2) {
            active.clear();
            setSpot(true);
          }
        }}
        onPointerUp={(e) => {
          if (contacts.current.delete(e.pointerId)) action();
        }}
        onLostPointerCapture={(e) => contacts.current.delete(e.pointerId)}
        onPointerCancel={() => contacts.current.clear()}
        onClick={(e) => {
          if (!e.detail) action();
        }}
      >
        {body
          ? ""
          : kind === "Flash"
            ? lightText
            : timer
              ? "Timer · 12s"
              : "Timer · off"}
      </button>
    );
  }
  function cover(closed: boolean) {
    if (locked || !normal) return;
    if (!closed) animate(true);
    setTimer(false);
    setSpot(false);
    cycle(0);
    void move({ type: "cover", closed });
  }
  const swipe = useRef<number | undefined>(undefined);
  function pin(label: string, x: number, y: number, click: () => void) {
    return (
      <button
        className={s.pin}
        style={{ left: x + "%", top: y + "%" }}
        aria-label={label + " on body"}
        disabled={locked}
        onClick={click}
      />
    );
  }
  function shutter(body: boolean) {
    return (
      <Shutter
        body={body}
        disabled={disabled || !ready}
        held={held}
        pressed={press}
        countdown={seconds}
        tick={tick}
        prepare={() => ({
          dxISO: film.iso,
          flash,
          timer,
          spot,
          spotGain: spot ? sampleSpot(cam.video.current!) : 1,
        })}
        release={(shot) => {
          setTimer(false);
          captureShot(shot);
        }}
      />
    );
  }
  const prepare = () => {
    if (part) void move({ type: "prepare", part });
  };
  const unload = () => void move({ type: "unloadDoor" });
  const remove = () => void move({ type: "removed" });
  const close = () => void move({ type: "closeBack" });
  const title = task
    ? "Load film"
    : doorOpen
      ? rewound
        ? "Remove cartridge"
        : "Back open"
      : rewound
        ? "E · Rewound"
        : auto
          ? auto.type === "loaded"
            ? "Loading film…"
            : auto.type === "advance"
              ? "Advancing…"
              : "Rewinding…"
          : coverClosed
            ? "Slide left to open"
            : "Frame " + count;
  return (
    <main className={s.camera}>
      <header>
        <strong>Olympus mju-II</strong>
        <span>{film.name}</span>
        <span>
          Roll {String(roll.number).padStart(3, "0")} · {saved} / {capacity}{" "}
          saved
        </span>
      </header>
      <div className={s.work} inert={!!prompt}>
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
            {live && <div className={s.reticle} data-spot={spot} />}
          </div>
          {!composing && (
            <div
              className={s.body}
              data-opening={opening}
              data-rewound={rewound}
              onPointerDown={(e) => {
                if (!e.isPrimary || (e.target as Element).closest("button"))
                  return;
                e.currentTarget.setPointerCapture(e.pointerId);
                swipe.current =
                  innerHeight > innerWidth ? e.clientY : e.clientX;
              }}
              onPointerUp={(e) => {
                if (!e.isPrimary || swipe.current === undefined) return;
                const dx =
                  (innerHeight > innerWidth ? e.clientY : e.clientX) -
                  swipe.current;
                swipe.current = undefined;
                if (view === "Closed" && dx < -32) cover(false);
                if (view === "Front" && dx > 32) cover(true);
              }}
              onPointerCancel={() => {
                swipe.current = undefined;
              }}
            >
              <Body
                view={opening && !coverClosed ? "Front" : view}
                count={count}
                mode={
                  normal && !coverClosed
                    ? [
                        spot ? "SP" : "",
                        timer ? "12" : "",
                        torch
                          ? cam.lit
                            ? "ON"
                            : ""
                          : flash === "flash"
                            ? "⚡"
                            : flash === "auto"
                              ? "A"
                              : flash === "off"
                                ? "–"
                                : "",
                      ].join(" ")
                    : ""
                }
                cartridge={!loading || loadingStep >= 2 ? film.iso : undefined}
                leader={!rewound && (!loading || loadingStep >= 3)}
              />
              {task ? (
                pin(task[0], task[1], task[2], prepare)
              ) : doorOpen ? (
                rewound ? (
                  pin("Remove cartridge", 38, 51, remove)
                ) : (
                  pin("Close back", 78, 50, close)
                )
              ) : rewound ? (
                pin("Open back", 6, 48, unload)
              ) : normal && !opening && view === "Rear" ? (
                <>
                  {pin("Viewfinder", 39, 22, activate)}
                  {pin("Open back", 6, 48, door)}
                  {modeButton("Flash", true)}
                  {modeButton("Timer", true)}
                  {!!saved && pin("Finish early", 53, 67, () => ask("finish"))}
                </>
              ) : normal && view === "Top" ? (
                live ? (
                  shutter(true)
                ) : (
                  pin("Start camera", 82, 53, activate)
                )
              ) : null}
            </div>
          )}
        </section>
        <aside>
          <h1>
            {opening
              ? "Opening…"
              : held
                ? spot
                  ? "Spot sampled"
                  : "Device exposure"
                : title}
          </h1>
          {low && <p>Storage low. Free space before shooting.</p>}
          {(notice || cam.error) && <p role="status">{cam.error || notice}</p>}
          {blocked ? (
            <button onClick={() => location.reload()}>Reload</button>
          ) : (
            <>
              {task ? (
                <button
                  className={s.primary}
                  disabled={locked}
                  onClick={prepare}
                >
                  {task[0]}
                </button>
              ) : doorOpen ? (
                <button
                  className={s.primary}
                  disabled={locked}
                  onClick={rewound ? remove : close}
                >
                  {rewound ? "Remove cartridge" : "Close back"}
                </button>
              ) : rewound ? (
                <button
                  className={s.primary}
                  disabled={locked}
                  onClick={unload}
                >
                  Open back
                </button>
              ) : auto ? (
                failed ? (
                  <button onClick={() => void move(auto)}>Retry</button>
                ) : (
                  <progress
                    max={1}
                    value={status === "rewinding" ? rewindProgress : undefined}
                  />
                )
              ) : coverClosed ? (
                <button
                  className={s.primary}
                  disabled={locked}
                  onClick={() => cover(false)}
                >
                  Open cover
                </button>
              ) : (
                <>
                  {composing ? (
                    live ? (
                      shutter(false)
                    ) : (
                      <button
                        className={s.primary}
                        disabled={locked}
                        onClick={activate}
                      >
                        {cam.opening ? "Starting…" : "Start camera"}
                      </button>
                    )
                  ) : (
                    <button
                      className={s.primary}
                      disabled={locked}
                      onClick={activate}
                    >
                      Viewfinder
                    </button>
                  )}
                  {live && (
                    <p>
                      {cam.device?.focus} · Simulated half-press · DX {film.iso}{" "}
                      simulated
                    </p>
                  )}
                  {(composing || view === "Rear") && (
                    <>
                      <div className={s.modes}>
                        {modeButton("Flash")}
                        {modeButton("Timer")}
                        <button
                          aria-pressed={spot}
                          disabled={locked}
                          onClick={() => setSpot(!spot)}
                        >
                          Spot
                        </button>
                      </div>
                      <p>
                        {spot
                          ? "Simulated Spot · sampled on press"
                          : "Flash + Timer together for Spot"}
                      </p>
                    </>
                  )}
                  {composing ? (
                    <button disabled={locked} onClick={() => setFinder(false)}>
                      Camera body
                    </button>
                  ) : (
                    <div className={s.modes}>
                      {(["Rear", "Top", "Front", "Base"] as const).map((v) => (
                        <button
                          key={v}
                          disabled={locked}
                          aria-pressed={v === view}
                          onClick={() => setAngle(v)}
                        >
                          {v}
                        </button>
                      ))}
                    </div>
                  )}
                  <button disabled={locked} onClick={() => cover(true)}>
                    Close cover
                  </button>
                  {!composing && live && (
                    <button disabled={locked} onClick={cam.stop}>
                      Stop camera
                    </button>
                  )}
                </>
              )}
              {normal && !composing && !!saved && (
                <button disabled={locked} onClick={() => ask("finish")}>
                  Finish early
                </button>
              )}
              {risky && !composing && (
                <button disabled={locked} onClick={door}>
                  Open back
                </button>
              )}
              {!composing && !auto && (
                <>
                  {editable && (
                    <button disabled={locked} onClick={change}>
                      Change selection
                    </button>
                  )}
                  <button disabled={locked} onClick={archive}>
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
                ? "Opening the back may cause simulated light leaks. This warning appears once per roll."
                : "You’ll lose " +
                  (capacity - saved) +
                  " unused frames. Rewind starts automatically."}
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
