import type { InterviewerAction } from "../app/types";
import { type Component, h } from "../shared/dom";
import type { ReadFile } from "./avatar/person";
import type { createStage } from "./avatar/scene";
import type { PersonId } from "./people";

const FRAME_MS = 1000 / 30; // enough for a face, and leaves time for recording

/** The interviewer, framed like a video call: talks, listens, blinks and moves. Stands in for the test's video. */
export function interviewer(readFile: ReadFile): Component {
  const canvas = h("canvas");
  const element = <div className="interviewer" role="img" ariaLabel="Interviewer">{canvas}</div>;
  const stillness = matchMedia("(prefers-reduced-motion: reduce)");
  let action: InterviewerAction = "idle";
  let person: PersonId | undefined;
  let stage: ReturnType<typeof createStage> | undefined;
  let running = false;

  async function openRoom() {
    const { createStage } = await import("./avatar/scene");
    const room = new Blob([await readFile("room.webp")], { type: "image/webp" });
    const background = h("canvas", { className: "room" });
    const picture = await createImageBitmap(room);
    Object.assign(background, { width: picture.width, height: picture.height });
    background.getContext("2d")?.drawImage(picture, 0, 0);
    element.prepend(background);
    return createStage(canvas, readFile);
  }

  async function show(id: PersonId) {
    element.classList.remove("ready");
    stage ??= openRoom();
    const { show: enter, draw } = await stage;
    await enter(id);
    if (running) return;
    running = true;
    let last = 0;
    const frame = (now: number) => {
      running = element.checkVisibility();
      if (!running) return; // the next interview starts it again
      requestAnimationFrame(frame);
      if (now - last < FRAME_MS - 2) return;
      const step = Math.min((now - last) / 1000, 0.1);
      last = now;
      if (stillness.matches) draw(0, 1, action === "talking" ? "idle" : action);
      else draw(now / 1000, step, action);
      element.classList.add("ready");
    };
    requestAnimationFrame(frame);
  }

  return {
    element,
    update(state) {
      action = state.interviewer;
      element.dataset.action = action;
      if (!state.person || state.person === person) return;
      person = state.person;
      // For example without WebGL. The questions are spoken, so the interview goes on without the picture.
      show(person).catch((e) => console.warn("[Tofia] No interviewer picture:", e));
    },
  };
}

export const interviewerStyles = `
.interviewer { display: grid; aspect-ratio: 16 / 9; inline-size: min(48rem, 100%, 60vh * 16 / 9); overflow: hidden; border-radius: 0.5rem; background: #cfc8be; filter: contrast(1.18) saturate(1.2); }
.interviewer canvas { grid-area: 1 / 1; inline-size: 100%; block-size: 100%; opacity: 0; }
.interviewer.ready canvas, .interviewer .room { opacity: 1; }
@media (prefers-reduced-motion: no-preference) {
  .interviewer canvas { transition: opacity 0.4s; }
}
`;
