import catalog from "../assets/catalog.png";
import onboarding from "../assets/onboarding.png";
import type { CameraId, FilmId } from "../profiles/registry";

// Decorative viewports into the approved concept sheets. All UI copy and hit areas are HTML.
const art = {
  hero: [catalog, 10, 203, 495, 506],
  "kodak-m35": [catalog, 603, 147, 328, 170],
  "fujica-m1": [catalog, 604, 403, 328, 169],
  "olympus-mju-ii": [catalog, 604, 653, 328, 166],
  "gold-200": [catalog, 1073, 178, 86, 96],
  "ultramax-400": [catalog, 1073, 292, 86, 96],
  "portra-400": [catalog, 1073, 402, 86, 96],
  c200: [catalog, 1073, 513, 86, 96],
  "tri-x-400": [catalog, 1073, 622, 86, 96],
  "hp5-plus-400": [catalog, 1073, 732, 86, 96],
  load: [onboarding, 44, 181, 202, 198],
  shoot: [onboarding, 30, 412, 224, 200],
  develop: [onboarding, 32, 644, 221, 220],
  archive: [onboarding, 523, 150, 494, 374],
  kit: [onboarding, 1034, 151, 490, 320],
} as const satisfies Record<
  CameraId | FilmId | "hero" | "load" | "shoot" | "develop" | "archive" | "kit",
  readonly [string, number, number, number, number]
>;

export function ProductArt({
  name,
  className,
}: {
  name: keyof typeof art;
  className?: string | undefined;
}) {
  const [url, x, y, width, height] = art[name];
  return (
    <span
      aria-hidden="true"
      className={className}
      style={{
        display: "block",
        aspectRatio: width + "/" + height,
        position: "relative",
        overflow: "hidden",
      }}
    >
      <img
        src={url}
        alt=""
        draggable={false}
        style={{
          position: "absolute",
          maxWidth: "none",
          width: 153600 / width + "%",
          height: 102400 / height + "%",
          left: (-100 * x) / width + "%",
          top: (-100 * y) / height + "%",
        }}
      />
    </span>
  );
}
