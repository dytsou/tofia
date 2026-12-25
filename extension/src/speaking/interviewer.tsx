import type { InterviewerAction } from "../app/types";
import { type Component, h } from "../shared/dom";
import room from "./avatar/room.svg";

const FRAME_MS = 1000 / 30; // enough for a face, and leaves time for recording

/** The interviewer, framed like a video call: talks, listens, blinks and moves. Stands in for the test's video. */
export function interviewer(): Component {
  const canvas = h("canvas");
  const element = <div className="interviewer" role="img" ariaLabel="Interviewer">{canvas}</div>;
  const stillness = matchMedia("(prefers-reduced-motion: reduce)");
  let action: InterviewerAction = "idle";
  let draw: Awaited<ReturnType<typeof load>> | undefined;
  let loading = false;
  let running = false;

  async function load() {
    const { createAvatar } = await import("./avatar/scene");
    return createAvatar(canvas);
  }

  function run() {
    if (running || !draw) return;
    running = true;
    let last = 0;
    const frame = (now: number) => {
      running = element.checkVisibility();
      if (!running) return; // the next interview starts it again
      requestAnimationFrame(frame);
      if (now - last < FRAME_MS - 2) return;
      const step = Math.min((now - last) / 1000, 0.1);
      last = now;
      if (stillness.matches) draw?.(0, 1, action === "talking" ? "idle" : action);
      else draw?.(now / 1000, step, action);
      element.classList.add("ready");
    };
    requestAnimationFrame(frame);
  }

  return {
    element,
    update(state) {
      action = state.interviewer;
      element.dataset.action = action;
      run();
      if (loading) return;
      loading = true;
      load().then(
        (loaded) => {
          draw = loaded;
          run();
        },
        // For example without WebGL. The questions are spoken, so the interview goes on without the picture.
        (e) => console.warn("[Tofia] No interviewer picture:", e),
      );
    },
  };
}

export const interviewerStyles = `
.interviewer { aspect-ratio: 16 / 9; inline-size: min(48rem, 100%, 60vh * 16 / 9); overflow: hidden; border-radius: 0.5rem; background: #d3cabc url('${room}') center / cover; }
.interviewer canvas { display: block; inline-size: 100%; block-size: 100%; opacity: 0; }
.interviewer.ready canvas { opacity: 1; }
@media (prefers-reduced-motion: no-preference) {
  .interviewer canvas { transition: opacity 0.4s; }
}
`;
