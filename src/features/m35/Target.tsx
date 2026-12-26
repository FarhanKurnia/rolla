import { BodyControl } from "../../shared/BodyControl";
import { targets, type Part } from "./mechanics";
import s from "./Camera.module.css";
export function Target({
  part,
  ...props
}: {
  part: Part;
  label: string;
  perform: () => void;
  disabled: boolean;
}) {
  const [, x, y] = targets[part];
  return (
    <BodyControl
      {...props}
      className={s.target}
      x={x}
      y={y}
      motion={
        part === "turn"
          ? "turn"
          : part === "advance" || part === "wheel"
            ? "slide"
            : undefined
      }
    />
  );
}
