import { useEffect, useRef, useState } from "react";
import { describeError, openCamera, release } from "../platform/camera";
import { configure, toggleLight, type Device } from "../platform/shooting";

export function useCamera(focusPolicy: "hold" | "device" | "auto" = "hold") {
  const video = useRef<HTMLVideoElement>(null);
  const [device, setDevice] = useState<Device>();
  const [lit, setLit] = useState(false);
  const [opening, setOpening] = useState(false);
  const [error, setError] = useState("");
  const [portrait, setPortrait] = useState(false);
  const generation = useRef(0);
  const stream = useRef<MediaStream | null>(null);

  function stop() {
    generation.current++;
    release(stream.current);
    stream.current = null;
    if (video.current) video.current.srcObject = null;
    setDevice(undefined);
    setOpening(false);
    setLit(false);
    setError("");
  }
  useEffect(() => {
    const hide = () => {
      if (document.hidden) stop();
    };
    window.addEventListener("pagehide", stop);
    document.addEventListener("visibilitychange", hide);
    return () => {
      window.removeEventListener("pagehide", stop);
      document.removeEventListener("visibilitychange", hide);
      stop();
    };
  }, []);

  async function start() {
    if (opening || device) return;
    const id = ++generation.current;
    setOpening(true);
    setError("");
    try {
      const source = await openCamera();
      const element = video.current;
      if (!element || id !== generation.current || document.hidden) {
        release(source);
        return;
      }
      stream.current = source;
      const track = source.getVideoTracks()[0]!;
      track.onended = () => {
        if (id === generation.current) {
          stop();
          setError("Camera disconnected. Try again.");
        }
      };
      element.srcObject = source;
      await element.play();
      if (id !== generation.current) return;
      const result = await configure(track, focusPolicy);
      if (id === generation.current) {
        setPortrait(element.videoHeight > element.videoWidth);
        setDevice(result);
        setOpening(false);
      }
    } catch (e) {
      if (id === generation.current) {
        stop();
        setError(describeError(e));
      }
    }
  }

  async function light() {
    if (!device) return;
    const id = generation.current;
    try {
      await toggleLight(device, !lit);
      if (id === generation.current) setLit(!lit);
    } catch {
      if (id === generation.current) {
        stop();
        setError(
          "Light unavailable. Restart the camera to continue without it.",
        );
      }
    }
  }
  return {
    device,
    video,
    opening,
    lit,
    error,
    portrait,
    stop,
    start,
    light,
    resize: () => {
      const v = video.current;
      if (v) setPortrait(v.videoHeight > v.videoWidth);
    },
  };
}
