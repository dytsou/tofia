import { isBusy } from "../app/practiceState.js";
import { errorMessage } from "../app/store.js";
import { h } from "../shared/dom.js";

const KEY = "saveRecordingsToDrive";

/** @param {import("../app/store.js").Platform} platform */
export const savesToDrive = async (platform) =>
  Boolean(platform.drive && (await platform.getValue(KEY)));

/**
 * Off by default. Turning it on signs in right away, so a problem shows up before the practice.
 * `available` is false where the platform has no Drive access.
 * @param {import("../app/store.js").Platform} platform
 * @returns {import("../shared/dom.js").Component & { available: boolean }}
 */
export function driveOption(platform) {
  const message = h("p", { role: "status" });
  const box = h("input", { type: "checkbox", id: "drive", "aria-describedby": "drive-help" });
  let connecting = false;
  let busy = false;
  const refresh = () => (box.disabled = connecting || busy);

  const showFailure = (e) =>
    message.replaceChildren(`Google Drive is not connected. ${errorMessage(e)}`);

  async function toggle() {
    const wanted = box.checked;
    connecting = true;
    refresh();
    message.replaceChildren();
    try {
      if (wanted) await platform.drive.getToken();
      await platform.setValue(KEY, wanted);
      message.replaceChildren(wanted ? "Google Drive is connected." : "");
    } catch (e) {
      box.checked = false;
      showFailure(e);
    }
    connecting = false;
    refresh();
  }

  box.addEventListener("change", toggle);
  savesToDrive(platform)
    .then((on) => (box.checked = on))
    .catch(showFailure);
  const help = "Each graded answer in the Doc links to its recording. The files stay private to you.";
  return {
    available: Boolean(platform.drive),
    element: h(
      "div",
      {},
      h("label", { className: "check" }, box, "Save recordings to my Google Drive"),
      h("small", { id: "drive-help" }, help),
      message,
    ),
    update(state) {
      busy = isBusy(state);
      refresh();
    },
  };
}
