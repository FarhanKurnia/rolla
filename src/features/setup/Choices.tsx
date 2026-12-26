import {
  cameras,
  films,
  type CameraId,
  type FilmId,
} from "../../profiles/registry";
import { ProductArt } from "../../shared/ProductArt";
import s from "./Setup.module.css";

const cameraNotes: Record<CameraId, string> = {
  "kodak-m35": "Fixed focus · Manual advance",
  "fujica-m1": "Weather ring · Manual advance",
  "olympus-mju-ii": "Autofocus · Auto advance",
};
const stockNotes: Record<FilmId, string> = {
  "gold-200": "Warm",
  "ultramax-400": "Vivid",
  "portra-400": "Soft tones",
  c200: "Natural",
  "tri-x-400": "Bold contrast",
  "hp5-plus-400": "Balanced tones",
};

function Choices<T extends CameraId | FilmId>({
  items,
  value,
  onChange,
  kind,
}: {
  items: { id: T; name: string; note: string }[];
  value: T;
  onChange: (id: T) => void;
  kind: "camera" | "film";
}) {
  return (
    <div
      className={s.list}
      role="radiogroup"
      aria-label={kind === "camera" ? "Camera" : "Film"}
    >
      {items.map(({ id, name, note }) => (
        <label key={id} className={kind === "camera" ? s.camera : s.film}>
          <input
            type="radio"

            name={kind}
            aria-label={name}
            checked={id === value}
            onChange={() => onChange(id)}
          />
          <ProductArt name={id} />
          <span className={s.label}>
            <strong>{name}</strong>
            <span>{note}</span>
          </span>
          {value === id && (
            <svg aria-hidden="true" className={s.check} viewBox="0 0 24 24">
              <path
                d="M6 12l4 4 8-8"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
              />
            </svg>
          )}
        </label>
      ))}
    </div>
  );
}
export function CameraChoices({
  camera,
  choose,
}: {
  camera: CameraId;
  choose: (id: CameraId) => void;
}) {
  return (
    <Choices
      kind="camera"
      items={(Object.keys(cameras) as CameraId[]).map((id) => ({
        id,
        name: cameras[id].name,
        note: cameraNotes[id],
      }))}
      value={camera}
      onChange={choose}
    />
  );
}
export function FilmChoices({
  film,
  choose,
}: {
  film: FilmId;
  choose: (id: FilmId) => void;
}) {
  return (
    <Choices
      kind="film"
      items={(Object.keys(films) as FilmId[]).map((id) => ({
        id,
        name: films[id].name,
        note:
          (films[id].type === "color-negative" ? "Color" : "B&W") +
          " · " +
          stockNotes[id],
      }))}
      value={film}
      onChange={choose}
    />
  );
}
