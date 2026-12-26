import { useRef, useState, useEffect } from "react";
import type { Rolls } from "../application/rolls";
import { canExpose, type Roll, type Action } from "../domain/roll";
import { original, type OlympusShot } from "../platform/shooting";
import { lowStorage } from "../application/library";
import { useCamera } from "./useCamera";

export interface CameraProps {
  service: Rolls;
  roll: Roll;
  update: (roll: Roll) => void;
  change: () => void;
  archive: () => void;
  interrupted: boolean;
}
export function useRollCamera(
  { service, roll, update, interrupted }: CameraProps,
  resetAngle: () => void,
) {
  const m1 = roll.camera === "fujica-m1";
  const cam = useCamera(
    roll.camera === "olympus-mju-ii" ? "auto" : m1 ? "device" : "hold",
  );
  const [low, warn] = useState(false);
  useEffect(() => {
    let active = true;
    navigator.storage
      ?.estimate?.()
      .then(({ quota, usage }) => {
        if (active && quota !== undefined && usage !== undefined)
          warn(lowStorage(quota - usage, quota));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [roll.saved]);
  const [finder, setFinder] = useState(false);
  const [notice, message] = useState(
    interrupted ? "Incomplete shot. No frame was used." : "",
  );
  const [prompt, ask] = useState<"door" | "finish" | null>(null);
  const [busy, setBusy] = useState("");
  const [blocked, block] = useState(false);
  const lock = useRef(false);
  const { session, saved, status } = roll;
  const ready = session.transport === "ready";
  const advance = session.transport === "manual";
  const live = !!cam.device;
  const editable =
    saved === 0 && (!session.doorOpen || !session.openings?.length);
  const risky = canExpose(roll);
  const disabled = !!busy || cam.opening || blocked;
  async function run(label: string, task: () => Promise<void>) {
    if (lock.current || disabled) return;
    lock.current = true;
    setBusy(label);
    message("");
    try {
      await task();
    } catch {
      try {
        await service.recover();
        const active = await service.active();
        if (!active || active.id !== roll.id) throw Error();
        update(active);
        if (active.revision !== roll.revision) {
          cam.stop();
          setFinder(false);
          resetAngle();
        }
        message(
          active.saved > saved
            ? "Frame saved. Roll restored."
            : "Couldn’t complete action. Check free space and retry.",
        );
      } catch {
        cam.stop();
        block(true);
        message(
          "Storage interrupted. Free space and reload to recover before retrying.",
        );
      }
    } finally {
      setBusy("");
      lock.current = false;
    }
  }
  function move(action: Action) {
    return run("Saving…", async () => {
      const next = await service.change(roll, action);
      if (
        next.session.doorOpen ||
        next.status === "early_finish" ||
        (action.type === "cover" && action.closed)
      ) {
        cam.stop();
        setFinder(false);
      }
      update(next);
      if (action.type !== "weather") resetAngle();
    });
  }
  function activate() {
    if (disabled) return;
    setFinder(true);
    message("");
    void cam.start();
  }
  function captureShot(olympus?: OlympusShot) {
    if (!live || !ready || !cam.device || !cam.video.current) return;
    const device = cam.device,
      video = cam.video.current;
    void run("Saving photo…", async () => {
      let source;
      try {
        source = await original(
          video,
          device,
          cam.lit,
          m1 ? (session.weather ?? "cloud") : undefined,
          olympus,
        );
      } catch {
        message(
          m1
            ? "Capture failed. Check the camera and retry."
            : "Capture failed. Check the camera or turn off the light and retry.",
        );
        return;
      }
      await service.save(roll, crypto.randomUUID(), source);
      const active = await service.active();
      if (!active || active.id !== roll.id) throw Error();
      update(active);
      if (active.status === "full") {
        cam.stop();
        setFinder(false);
      }
      message(
        source.device.method === "Video frame"
          ? "Saved from video · reduced quality"
          : "Frame saved",
      );
    });
  }
  function door() {
    if (!roll.warnedAboutLight) {
      ask("door");
      return;
    }
    openBack();
  }
  function openBack() {
    void move({
      type: "openBack",
      id: crypto.randomUUID(),
      seed: crypto.randomUUID(),
    });
  }
  const advanceFilm = () => void move({ type: "advance" });
  const toggle = () => void run("Updating light…", cam.light);
  return {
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
    shoot: () => captureShot(),
    captureShot,
    door,
    openBack,
    advanceFilm,
    toggle,
  };
}
