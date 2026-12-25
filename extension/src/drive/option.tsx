import { isBusy } from "../app/practiceState";
import { errorMessage, type Platform } from "../app/store";
import { type Component, h } from "../shared/dom";

const KEY = "saveRecordingsToDrive";

export const savesToDrive = async (platform: Platform) =>
  Boolean(platform.drive && (await platform.getValue(KEY)));

/**
 * Off by default. Turning it on signs in right away, so a problem shows up before the practice.
 * `available` is false where the platform has no Drive access.
 */
export function driveOption(platform: Platform): Component & { available: boolean } {
  const message = <p role="status" />;
  const box = h("input", { type: "checkbox", id: "drive", "aria-describedby": "drive-help" });
  let connecting = false;
  let busy = false;
  const refresh = () => (box.disabled = connecting || busy);

  const showFailure = (e: unknown) =>
    message.replaceChildren(`Google Drive is not connected. ${errorMessage(e)}`);

  async function toggle() {
    const wanted = box.checked;
    connecting = true;
    refresh();
    message.replaceChildren();
    try {
      if (wanted) await platform.drive?.getToken();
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
    element: (
      <div>
        <label className="check">
          {box}
          Save recordings to my Google Drive
        </label>
        <small id="drive-help">{help}</small>
        {message}
      </div>
    ),
    update(state) {
      busy = isBusy(state);
      refresh();
    },
  };
}
