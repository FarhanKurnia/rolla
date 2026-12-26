import { olympusPreparation, type Action, type Roll } from "../../domain/roll";

// Simulated motor increments. A persisted roll is enough to resume each step.
export function motor(roll: Roll): Action | undefined {
  const { status, session } = roll;
  if (roll.camera !== "olympus-mju-ii" || session.doorOpen) return;
  if (status === "loading" && session.loadingStep === olympusPreparation.length)
    return { type: "loaded" };
  if (status === "shooting" && session.transport === "automatic")
    return { type: "advance" };
  if (status === "full" || status === "early_finish") return { type: "rewind" };
  if (status === "rewinding" && session.rewindProgress < 1)
    return {
      type: "rewindProgress",
      progress: Math.min(1, session.rewindProgress + 0.25),
    };
}

export function displayCount({ saved, status, session }: Roll) {
  if (status === "rewinding")
    return session.rewindProgress === 1
      ? "E"
      : String(Math.ceil(saved * (1 - session.rewindProgress)));
  if (status === "full" || status === "early_finish") return String(saved);
  if (session.coverClosed || status === "loading") return "";
  return String(saved + (session.transport === "ready" ? 1 : 0));
}
