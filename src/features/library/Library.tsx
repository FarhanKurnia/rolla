import { useEffect, useState } from "react";
import type { Rolls } from "../../application/rolls";
import type { Roll } from "../../domain/roll";
import {
  available,
  label,
  numbers,
  thumbnail,
  visible,
} from "../../application/library";
import { cameras, films } from "../../profiles/registry";
import { Detail } from "./Detail";
import { Settings } from "./Settings";
import { Actions, type Operation } from "./Actions";
import s from "./Library.module.css";

type Props = {
  service: Rolls;
  initial: Roll | undefined;
  resume: boolean;
  close: () => void;
  next: () => void;
};
function Thumb({
  service,
  roll,
  n,
}: {
  service: Rolls;
  roll: Roll;
  n: number;
}) {
  const [url, set] = useState<string>();
  useEffect(() => {
    let live = true,
      object = "";
    thumbnail(service, roll, n)
      .then((blob) => {
        if (!live) return;
        if (blob) object = URL.createObjectURL(blob);
        set(object);
      })
      .catch(() => {
        if (live) set("");
      });
    return () => {
      live = false;
      if (object) URL.revokeObjectURL(object);
    };
  }, [service, roll, n]);
  return url ? (
    <img alt="" src={url} />
  ) : (
    <span>{url === "" ? "Unavailable" : "…"}</span>
  );
}

function Caption({ roll }: { roll: Roll }) {
  return (
    <div className={s.caption}>
      <strong>{label(roll)}</strong>
      <small>
        {new Date(roll.createdAt).toLocaleDateString("en-GB", {
          day: "numeric",
          month: "short",
          year: "numeric",
        })}
      </small>
      <span>
        {cameras[roll.camera].name} · {films[roll.film].name}
      </span>
      <small>
        {available(roll).length}{" "}
        {available(roll).length === 1 ? "photo" : "photos"}
      </small>
    </div>
  );
}

export function Library({ service, initial, close, resume, next }: Props) {
  const [roll, setRoll] = useState(
    initial && visible(initial) ? initial : undefined,
  );
  const [rolls, list] = useState<Roll[]>();
  const [failed, fail] = useState(false);
  const [settings, showSettings] = useState(false);
  const [detail, view] = useState<number>();
  const [selection, select] = useState<number[] | null>(null);
  const [operation, choose] = useState<Operation>();
  const [refresh, reload] = useState(0);
  const [notice, message] = useState("");
  useEffect(() => {
    let live = true;
    service.db.rolls
      .orderBy("number")
      .reverse()
      .toArray()
      .then((items) => {
        if (live) list(items.filter(visible));
      })
      .catch(() => {
        if (live) fail(true);
      });
    return () => {
      live = false;
    };
  }, [service, refresh]);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [roll, settings, detail, operation]);
  const all = roll ? available(roll) : [];
  const batch = selection?.length ? selection : all;
  const back = () => {
    setRoll(undefined);
    select(null);
    view(undefined);
    message("");
  };
  const home = resume ? close : next;
  const homeLabel = resume ? "Back to Rolla" : "New roll";
  if (settings)
    return <Settings service={service} close={() => showSettings(false)} />;
  if (roll && operation)
    return (
      <Actions
        service={service}
        roll={roll}
        operation={operation}
        cancel={() => choose(undefined)}
        done={(updated, text) => {
          message(text);
          view(undefined);
          select(null);
          choose(undefined);
          reload((n) => n + 1);
          setRoll(available(updated).length ? updated : undefined);
        }}
      />
    );
  if (roll && detail !== undefined)
    return (
      <Detail
        key={detail}
        service={service}
        number={detail}
        roll={roll}
        open={view}
        close={() => view(undefined)}
        exportOne={() => choose({ kind: "export", frames: [detail] })}
        remove={() => choose({ kind: "delete", frames: [detail] })}
      />
    );
  return (
    <main className={s.page}>
      <header>
        <button onClick={roll ? back : home}>
          ← {roll ? "Archive" : homeLabel}
        </button>
        <button onClick={() => showSettings(true)}>Settings</button>
      </header>
      {notice && <p role="status">{notice}</p>}
      {!roll ? (
        <>
          <h1>Film archive</h1>
          <p>Developed rolls · On this device</p>
          {failed ? (
            <p role="alert">
              Couldn’t read archive. <a href="/">Reload</a>
            </p>
          ) : !rolls ? (
            <p role="status">Opening archive…</p>
          ) : !rolls.length ? (
            <p>No developed rolls yet.</p>
          ) : (
            rolls.map((item) => (
              <button
                className={s.card}
                key={item.id}
                onClick={() => {
                  setRoll(item);
                  message("");
                }}
              >
                <Caption roll={item} />
                <div className={s.strip}>
                  {available(item)
                    .slice(0, 4)
                    .map((n) => (
                      <Thumb key={n} service={service} roll={item} n={n} />
                    ))}
                </div>
                <small>
                  {item.status === "partially_developed"
                    ? "Partially developed"
                    : "Developed"}{" "}
                  · Open sheet →
                </small>
              </button>
            ))
          )}
        </>
      ) : (
        <>
          <Caption roll={roll} />
          <h1>Contact sheet</h1>
          <div className={s.row}>
            <p aria-live="polite">
              {selection
                ? selection.length + " selected"
                : "Tap a photo to open"}
            </p>
            <button onClick={() => select(selection ? null : [])}>
              {selection ? "Done" : "Select"}
            </button>
          </div>
          <div className={s.sheet}>
            {numbers(roll).map((n) => {
              const ok = all.includes(n),
                marked = selection?.includes(n);
              return (
                <button
                  key={n}
                  disabled={!ok}
                  aria-label={"Frame " + n + (ok ? "" : " unavailable")}
                  aria-pressed={selection ? !!marked : undefined}
                  onClick={() =>
                    selection
                      ? select(
                          marked
                            ? selection.filter((f) => f !== n)
                            : [...selection, n],
                        )
                      : view(n)
                  }
                >
                  {ok ? (
                    <Thumb service={service} roll={roll} n={n} />
                  ) : (
                    <span>Unavailable</span>
                  )}
                  <small>
                    {String(n).padStart(2, "0")} {marked ? "✓" : ""}
                  </small>
                </button>
              );
            })}
          </div>
          <button
            className={s.primary}
            disabled={!batch.length || selection?.length === 0}
            onClick={() => choose({ kind: "export", frames: batch })}
          >
            {selection ? "Export selected" : "Export roll"}
          </button>
          <div className={s.row}>
            <button onClick={home}>{homeLabel}</button>
            <button
              className={s.danger}
              disabled={!batch.length || selection?.length === 0}
              onClick={() => choose({ kind: "delete", frames: batch })}
            >
              {selection ? "Delete selected" : "Delete roll"}
            </button>
          </div>
          {roll.job?.failed?.length ? (
            <p>Failed frames are excluded. Find recovery copies in Settings.</p>
          ) : null}
          <button
            disabled={!all.length}
            onClick={() => choose({ kind: "cleanup", frames: all })}
          >
            Manage originals
          </button>
        </>
      )}
    </main>
  );
}
