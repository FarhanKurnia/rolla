import { expect, it, vi } from "vitest";
import { describeError, inspect, release } from "../src/platform/camera";

it.each([
  ["NotAllowedError", "site settings"],
  ["NotFoundError", "No usable camera"],
  ["NotReadableError", "Close other camera apps"],
])("explains %s recovery", (name, hint) => {
  expect(describeError(new DOMException("", name))).toContain(hint);
});

it("only reports allowed capabilities without identifying the device", () => {
  const track = {
    getSettings: () => ({ deviceId: "secret" }),
    getCapabilities: () => ({
      focusMode: ["continuous"],
      torch: false,
      groupId: "secret",
    }),
  } as unknown as MediaStreamTrack;
  const data = inspect(track);
  expect(data.focusMode).toContain("continuous");
  expect(data.torch).toBe("false");
  expect(data.iso).toBe("Not reported");
  expect(JSON.stringify(data)).not.toContain("secret");
});

it("stops every stream track", () => {
  const stop = vi.fn();
  release({ getTracks: () => [{ stop }, { stop }] } as unknown as MediaStream);
  expect(stop).toHaveBeenCalledTimes(2);
});
