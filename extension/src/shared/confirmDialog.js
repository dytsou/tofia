import { h } from "./dom.js";

/**
 * @param {{ title: string, text: string, confirm: string }} words `confirm` names the destructive button
 * @returns {{ element: HTMLDialogElement, ask: () => Promise<boolean> }}
 */
export function confirmDialog({ title, text, confirm }) {
  const form = h(
    "form",
    { method: "dialog", className: "row" },
    h("button", { value: "keep", autofocus: true }, "Keep it"),
    h("button", { value: "confirm", className: "danger" }, confirm),
  );
  const element = h("dialog", { ariaLabel: title }, h("h1", {}, title), h("p", {}, text), form);
  return {
    element,
    ask() {
      element.showModal();
      // Not the close event: it comes late, and could answer the next question instead.
      return new Promise((resolve) => {
        form.onsubmit = (event) => resolve(event.submitter.value === "confirm");
        element.oncancel = () => resolve(false); // Esc
      });
    },
  };
}
