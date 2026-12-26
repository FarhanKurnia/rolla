import { select, type CameraId, type FilmId } from "../profiles/registry";

export const capacity = 36;
export const minimumDevelopmentMs = (roll: Roll) => roll.saved * 1000;

type Status =
  | "loading"
  | "empty"
  | "shooting"
  | "early_finish"
  | "full"
  | "rewinding"
  | "closed"
  | "developing"
  | "development_failed"
  | "developed"
  | "partially_developed";

export const preparation = [
  "unlatch",
  "lift",
  "insert",
  "lower",
  "hook",
  "tension",
  "align",
  "close",
  "advanceFirst",
  "pressFirst",
  "advanceSecond",
  "pressSecond",
] as const;
// M1 transport is modeled independently from the M35 preparation cycles.
export const m1Preparation = [
  "unlatch",
  "lift",
  "insert",
  "lower",
  "hook",
  "align",
  "close",
  "advanceFirst",
  "pressFirst",
  "advanceSecond",
] as const;
export const olympusPreparation = [
  "unlatch",
  "insert",
  "align",
  "close",
] as const;
export function preparationFor(camera: CameraId): readonly Preparation[] {
  if (camera === "olympus-mju-ii") return olympusPreparation;
  return camera === "fujica-m1" ? m1Preparation : preparation;
}
export type Preparation = (typeof preparation)[number];

export type Opening = {
  id: string;
  position: number;
  transport: Session["transport"];
  rewindProgress: number;
  openedAt: number;
  durationMs?: number;
  seed: string;
  version: 1;
};

export type Weather = "sun" | "cloud";
type Session = {
  weather?: Weather;
  crankRaised?: boolean;
  openings?: Opening[];
  transport:
    | "loading"
    | "ready"
    | "manual"
    | "automatic"
    | "finished"
    | "rewinding"
    | "removed";
  coverClosed: boolean;
  doorOpen: boolean;
  loadingStep: number;
  rewindProgress: number;
};
export interface Roll extends Omit<ReturnType<typeof select>, "filmVersion"> {
  // Persisted rolls include older versions. The recipe resolver validates each pair.
  filmVersion: number;
  id: string;
  number: number;
  revision: number;
  status: Status;
  warnedAboutLight?: boolean;
  saved: number;
  createdAt: number;
  session: Session;
  finishedAt?: number;
  job?: {
    startedAt: number;
    engine: string;
    retries: number;
    printLight?: { version: 1; seed: string };
    failed?: number[];
  };
  revealedAt?: number;
  deletedNumbers?: number[];
  developedAt?: number;
}

function initialSession(camera: CameraId): Session {
  return {
    ...(camera === "fujica-m1" ? { weather: "cloud" as const } : {}),
    transport: "loading",
    coverClosed: camera === "olympus-mju-ii",
    doorOpen: false,
    loadingStep: 0,
    rewindProgress: 0,
  };
}

export function newRoll(
  id: string,
  number: number,
  camera: CameraId,
  film: FilmId,
  now: number,
): Roll {
  return {
    id,
    number,
    ...select(camera, film),
    createdAt: now,
    status: "loading",
    saved: 0,
    revision: 0,
    session: initialSession(camera),
  };
}

export function canExpose(roll: Roll) {
  const { status, session } = roll;
  return (
    !session.doorOpen &&
    session.rewindProgress < 1 &&
    (status === "loading"
      ? session.loadingStep > preparationFor(roll.camera).indexOf("close")
      : ["empty", "shooting", "full", "early_finish", "rewinding"].includes(
          status,
        ))
  );
}

export type Action =
  | { type: "weather"; value: Weather }
  | { type: "select"; camera: CameraId; film: FilmId }
  | { type: "prepare"; part: Preparation }
  | { type: "openBack"; id: string; seed: string }
  | { type: "closeBack" | "unloadDoor" | "liftCrank" }
  | {
      type:
        | "loaded"
        | "advance"
        | "finishConfirmed"
        | "rewind"
        | "removed"
        | "failed"
        | "retry";
    }
  | { type: "cover"; closed: boolean }
  | { type: "rewindProgress"; progress: number }
  | { type: "develop"; engine: string }
  | { type: "complete" | "acceptPartial"; verified: number };

export function completed(roll: Roll) {
  return roll.status === "developed" || roll.status === "partially_developed";
}

// Only the persistence coordinator may commit this transition.
export function afterSave(roll: Roll, now: number): Roll {
  const { session, status, advance } = roll;
  if (
    (status !== "empty" && status !== "shooting") ||
    session.transport !== "ready" ||
    session.coverClosed ||
    session.doorOpen ||
    (advance !== "manual" && advance !== "automatic") ||
    roll.saved >= capacity
  )
    throw new Error("Camera not ready");
  const full = roll.saved + 1 === capacity;
  return {
    ...roll,
    revision: roll.revision + 1,
    saved: roll.saved + 1,
    status: full ? "full" : "shooting",
    ...(full ? { finishedAt: now } : {}),
    session: { ...session, transport: full ? "finished" : advance },
  };
}

export function transition(roll: Roll, action: Action, now: number): Roll {
  const r = {
    ...roll,
    revision: roll.revision + 1,
    session: { ...roll.session },
  };
  const { session, status, job } = r;
  const invalid = () => {
    throw new Error("Invalid " + action.type + " during " + status);
  };
  const manual = r.camera === "kodak-m35" || r.camera === "fujica-m1";
  const steps = preparationFor(r.camera);
  if (
    session.doorOpen &&
    (status !== "loading" || session.loadingStep > steps.indexOf("close")) &&
    session.transport !== "removed" &&
    !(action.type === "cover" && action.closed) &&
    action.type !== "closeBack" &&
    action.type !== "liftCrank" &&
    action.type !== "removed"
  )
    return invalid();
  switch (action.type) {
    case "select":
      if (status !== "loading" && status !== "empty") return invalid();
      return {
        ...r,
        ...select(action.camera, action.film),
        status: "loading",
        session: initialSession(action.camera),
      };
    case "prepare": {
      if (status !== "loading" || steps[session.loadingStep] !== action.part)
        return invalid();
      // Previously selectable M1 rolls stored an unknown advance mode before any shot.
      if (r.camera === "fujica-m1" && !session.loadingStep && !r.saved) {
        r.advance = "manual";
        session.weather ??= "cloud";
      }
      session.loadingStep++;
      if (action.part === "unlatch") session.doorOpen = true;
      if (action.part === "lift") session.crankRaised = true;
      if (action.part === "lower") session.crankRaised = false;
      if (action.part === "close") session.doorOpen = false;
      if (manual && session.loadingStep === steps.length) {
        r.status = "empty";
        session.transport = "ready";
      }
      break;
    }
    case "openBack": {
      if (!canExpose(roll) || !action.id || !action.seed) return invalid();
      session.doorOpen = true;
      r.warnedAboutLight = true;
      session.openings = [
        ...(session.openings ?? []),
        {
          id: action.id,
          seed: action.seed,
          version: 1,
          openedAt: now,
          position: r.saved,
          transport: session.transport,
          rewindProgress: session.rewindProgress,
        },
      ];
      break;
    }
    case "closeBack": {
      const events = session.openings;
      const event = events?.at(-1);
      if (
        !session.doorOpen ||
        !events ||
        !event ||
        event.durationMs !== undefined
      )
        return invalid();
      session.openings = [
        ...events.slice(0, -1),
        { ...event, durationMs: Math.max(0, now - event.openedAt) },
      ];
      session.doorOpen = false;
      break;
    }
    case "unloadDoor":
      if (
        status !== "rewinding" ||
        session.rewindProgress !== 1 ||
        (r.camera === "fujica-m1" && !session.crankRaised)
      )
        return invalid();
      session.doorOpen = true;
      break;
    case "liftCrank":
      if (
        !manual ||
        status !== "rewinding" ||
        session.rewindProgress !== 1 ||
        (r.camera === "kodak-m35" && !session.doorOpen) ||
        session.crankRaised
      )
        return invalid();
      session.crankRaised = true;
      break;
    case "loaded":
      if (manual || session.doorOpen || session.loadingStep !== steps.length)
        return invalid();
      if (status !== "loading" || r.advance !== "automatic") return invalid();
      r.status = "empty";
      session.transport = "ready";
      break;
    case "cover":
      if (
        r.camera !== "olympus-mju-ii" ||
        !["empty", "shooting"].includes(status) ||
        (session.doorOpen && !action.closed) ||
        session.coverClosed === action.closed
      )
        return invalid();
      session.coverClosed = action.closed;
      break;
    case "weather":
      if (
        r.camera !== "fujica-m1" ||
        !["empty", "shooting"].includes(status) ||
        !["sun", "cloud"].includes(action.value)
      )
        return invalid();
      session.weather = action.value;
      break;
    case "advance":
      if (
        status !== "shooting" ||
        !["manual", "automatic"].includes(session.transport)
      )
        return invalid();
      session.transport = "ready";
      break;
    case "finishConfirmed":
      if (status !== "shooting") return invalid();
      r.status = "early_finish";
      r.finishedAt = now;
      session.transport = "finished";
      break;
    case "rewind":
      if (status !== "early_finish" && status !== "full") return invalid();
      r.status = "rewinding";
      session.transport = "rewinding";
      break;
    case "rewindProgress":
      if (
        status !== "rewinding" ||
        !Number.isFinite(action.progress) ||
        action.progress < session.rewindProgress ||
        action.progress > 1
      )
        return invalid();
      session.rewindProgress = action.progress;
      break;
    case "removed":
      if (
        status !== "rewinding" ||
        session.rewindProgress !== 1 ||
        !session.doorOpen ||
        (manual && !session.crankRaised)
      )
        return invalid();
      session.transport = "removed";
      r.status = "closed";
      break;
    case "develop":
      if (status !== "closed" || !action.engine.trim()) return invalid();
      r.job = { startedAt: now, engine: action.engine, retries: 0 };
      r.status = "developing";
      break;
    case "failed":
      if (status !== "developing") return invalid();
      r.status = "development_failed";
      break;
    case "retry":
      if (status !== "development_failed" || !job) return invalid();
      r.job = {
        startedAt: job.startedAt,
        engine: job.engine,
        retries: job.retries + 1,
        ...(job.printLight ? { printLight: job.printLight } : {}),
      };
      r.status = "developing";
      break;
    case "complete":
    case "acceptPartial":
      if (
        !job ||
        now - job.startedAt < minimumDevelopmentMs(r) ||
        !Number.isInteger(action.verified)
      )
        return invalid();
      if (action.type === "complete") {
        if (status !== "developing" || action.verified !== r.saved)
          return invalid();
        r.status = "developed";
      } else {
        if (
          status !== "development_failed" ||
          !job.retries ||
          action.verified <= 0 ||
          action.verified >= r.saved
        )
          return invalid();
        r.status = "partially_developed";
      }
      r.developedAt = now;
      break;
    default:
      return invalid();
  }
  return r;
}
