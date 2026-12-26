import { ProductArt } from "../../shared/ProductArt";
import { capacity, type Roll } from "../../domain/roll";
import {
  cameras,
  films,
  type CameraId,
  type FilmId,
} from "../../profiles/registry";
import s from "./Setup.module.css";

export function Welcome() {
  return (
    <>
      <p className={s.subtitle}>Analog photography simulator</p>
      <div className={s.hero}>
        <ProductArt name="hero" />
      </div>
      <h2>
        Make every
        <br />
        frame count.
      </h2>
      <p className={s.body}>
        Shoot up to {capacity} frames. See your photos when you develop the
        roll.
      </p>
    </>
  );
}
export function Guide() {
  const steps = [
    ["load", "Load a roll", "Choose a camera and film."],
    ["shoot", "Take up to 36 shots", "Each shot stays hidden."],
    ["develop", "Develop your film", "Open the envelope to see your photos."],
  ] as const;
  return (
    <ol className={s.list}>
      {steps.map(([image, title, copy], i) => (
        <li key={image} className={s.instruction}>
          <ProductArt name={image} />
          <div>
            <span>0{i + 1}</span>
            <strong>{title}</strong>
            <p>{copy}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
export function Disclosure() {
  return (
    <>
      <ProductArt className={s.scene} name="archive" />
      <h2>Rolla saves your photos in this browser. There’s no cloud backup.</h2>
      <p className={s.note}>
        Clearing site data or running low on space can erase your rolls. Export
        photos you want to keep. On iPhone, Safari and the Home Screen app can
        have separate libraries.
      </p>
    </>
  );
}
export function Summary({
  camera,
  film,
  roll,
}: {
  camera: CameraId;
  film: FilmId;
  roll?: Roll;
}) {
  return (
    <>
      {camera === "kodak-m35" && film === "gold-200" ? (
        <ProductArt name="kit" className={s.scene} />
      ) : (
        <div className={s.kit}>
          <ProductArt name={camera} />
          <ProductArt name={film} />
        </div>
      )}
      <dl className={s.specs}>
        <div>
          <dt>Camera</dt>
          <dd>{cameras[camera].name}</dd>
        </div>
        <div>
          <dt>Film</dt>
          <dd>{films[film].name}</dd>
        </div>
        {roll ? (
          <>
            <div>
              <dt>Saved</dt>
              <dd>
                {roll.saved} / {capacity}
              </dd>
            </div>
            <div>
              <dt>Remaining</dt>
              <dd>{capacity - roll.saved} frames</dd>
            </div>
            <div>
              <dt>Status</dt>
              <dd>{roll.status.replaceAll("_", " ")}</dd>
            </div>
          </>
        ) : (
          <div>
            <dt>Capacity</dt>
            <dd>{capacity} exposures</dd>
          </div>
        )}
      </dl>
      <p className={s.note}>
        {roll
          ? "Your selection is saved on this device."
          : camera === "fujica-m1"
            ? "Sun and Cloud simulate brightness during development. Focus follows the device. No flash accessory."
            : camera === "kodak-m35"
              ? "After your first photo, finish and develop this roll to switch cameras or film."
              : "Automatic transport and DX are simulated. Focus and flash depend on the device."}
      </p>
    </>
  );
}
