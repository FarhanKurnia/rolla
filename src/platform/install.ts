import { useSyncExternalStore } from "react";

interface InstallRequest extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}
const display = window.matchMedia?.("(display-mode: standalone)");
const listeners = new Set<() => void>();
function changed() {
  for (const listener of listeners) listener();
}
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
let request: InstallRequest | undefined;
let installed = false;
export function watchInstall() {
  window.addEventListener("beforeinstallprompt", (event) => {
    if (typeof Reflect.get(event, "prompt") !== "function") return;
    event.preventDefault();
    request = event as InstallRequest;
    installed = false;
    changed();
  });
  window.addEventListener("appinstalled", () => {
    request = undefined;
    installed = true;
    changed();
  });
  display?.addEventListener?.("change", changed);
  window.addEventListener("pageshow", changed);
}
function state() {
  if (display?.matches || Reflect.get(navigator, "standalone") === true)
    return "standalone";
  if (installed) return "installed";
  return request ? "available" : "browser";
}
export function useInstall() {
  return useSyncExternalStore(subscribe, state);
}
export async function promptInstall() {
  const active = request;
  if (!active) return;
  request = undefined;
  changed();
  await active.prompt();
  return (await active.userChoice).outcome;
}
export function appleMobile() {
  return (
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
  );
}
