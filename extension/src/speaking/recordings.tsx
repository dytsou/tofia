import type { Recording } from "../app/types";
import { type Component, h } from "../shared/dom";

const recordingItem = ({ number, blob }: Recording) => (
  <li>
    {`Question ${number}`}
    {h("audio", {
      controls: true,
      src: URL.createObjectURL(blob),
      ariaLabel: `Your answer to question ${number}`,
    })}
  </li>
);

export function recordingList(): Component {
  const element = <ul className="plain stack" ariaLabel="Your recordings" />;
  let shown = "";
  return {
    element,
    update({ recordings }) {
      // Rebuild only for new recordings, so playback is not interrupted.
      const key = recordings.map((r) => r.number).join();
      if (key === shown) return;
      shown = key;
      for (const audio of element.querySelectorAll("audio")) URL.revokeObjectURL(audio.src);
      element.replaceChildren(...recordings.map(recordingItem));
    },
  };
}
