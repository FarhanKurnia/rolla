import type { Input } from "./plan";
import { render } from "./render";
self.onmessage = async ({
  data,
}: MessageEvent<{ input: Input; limit: number }>) => {
  try {
    self.postMessage(await render(data.input, data.limit));
  } catch {
    self.postMessage(null);
  }
};
