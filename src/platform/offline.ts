const unavailable = "Offline access unavailable in this browser or preview.";
const incomplete =
  "Offline files incomplete. Connect to the internet, check free space and refresh status.";
let registration: Promise<ServiceWorkerRegistration | undefined> | undefined;
export function startOffline() {
  if (
    !import.meta.env.PROD ||
    !window.isSecureContext ||
    !("serviceWorker" in navigator)
  )
    return;
  registration = register();
}
async function register() {
  try {
    return await navigator.serviceWorker.register("/sw.js", {
      updateViaCache: "none",
    });
  } catch {
    return undefined;
  }
}
async function installed(reg: ServiceWorkerRegistration) {
  if (reg.active) return reg.active;
  const pending = reg.installing ?? reg.waiting;
  if (!pending) return;
  return new Promise<ServiceWorker | undefined>((resolve) => {
    const timeout = window.setTimeout(() => finish(), 12000);
    function finish(worker?: ServiceWorker) {
      window.clearTimeout(timeout);
      pending!.removeEventListener("statechange", check);
      resolve(worker);
    }
    function check() {
      if (pending!.state === "redundant") finish();
      else if (pending!.state === "activated") finish(pending!);
    }
    pending.addEventListener("statechange", check);
    check();
  });
}
async function inspect() {
  if (!registration) return unavailable;
  let reg = await registration;
  if (!reg || (!reg.active && !reg.installing && !reg.waiting)) {
    registration = register();
    reg = await registration;
  }
  if (!reg) return incomplete;
  const worker = await installed(reg);
  if (!worker) return incomplete;
  const channel = new MessageChannel();
  const ready = await new Promise<boolean>((resolve) => {
    const timer = setTimeout(() => resolve(false), 8000);
    channel.port1.onmessage = (e) => {
      clearTimeout(timer);
      resolve(e.data === true);
    };
    worker.postMessage("check-rolla-cache", [channel.port2]);
  });
  channel.port1.close();
  if (!ready) return incomplete;
  return reg.waiting
    ? "Ready offline. Close all Rolla tabs to apply the update."
    : "Ready offline. Keep this browser’s site data to retain access.";
}
export async function offlineStatus() {
  let id: number | undefined;
  try {
    return await Promise.race([
      inspect(),
      new Promise<string>((resolve) => {
        id = window.setTimeout(() => resolve(incomplete), 15000);
      }),
    ]);
  } catch {
    return incomplete;
  } finally {
    window.clearTimeout(id);
  }
}
