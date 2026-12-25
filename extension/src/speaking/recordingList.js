import { h } from "../shared/dom.js";

function recordingItem({ number, blob }) {
  const audio = h("audio", {
    controls: true,
    src: URL.createObjectURL(blob),
    ariaLabel: `Your answer to question ${number}`,
  });
  return h("li", {}, `Question ${number}`, audio);
}

/** @returns {import("../shared/dom.js").Component} */
export function recordingList() {
  const element = h("ul", { className: "plain stack", ariaLabel: "Your recordings" });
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
