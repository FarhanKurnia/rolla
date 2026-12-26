import { plan, type Input } from "./plan";
import { render, type Result } from "./render";

async function background(input: Input, limit: number) {
  const worker = new Worker(new URL("./worker.ts", import.meta.url), {
    type: "module",
  });
  try {
    return await new Promise<Result>((resolve, reject) => {
      worker.onmessage = ({ data }: MessageEvent<Result | null>) =>
        data ? resolve(data) : reject(Error("Worker unavailable"));
      worker.onerror = worker.onmessageerror = () =>
        reject(Error("Worker failed"));
      worker.postMessage({ input, limit });
    });
  } finally {
    worker.terminate();
  }
}

async function execute(input: Input) {
  const memory = Reflect.get(navigator, "deviceMemory");
  const limit = typeof memory === "number" && memory >= 8 ? 12000000 : 6000000;
  plan(input, limit);
  if (typeof Worker !== "undefined" && typeof OffscreenCanvas !== "undefined") {
    try {
      return await background(input, limit);
    } catch {
      /* Retry on main thread. */
    }
  }
  return render(input, limit, false);
}
let tail = Promise.resolve();
// Pass only verified originals. The development coordinator owns publication.
export function renderFrame(input: Input) {
  const result = tail.then(() => execute(input));
  tail = result.then(
    () => undefined,
    () => undefined,
  );
  return result;
}
