import { h } from "../shared/dom.js";

/** @returns {{ element: HTMLDialogElement, ask: () => Promise<boolean> }} */
export function discardDialog() {
  const element = h(
    "dialog",
    { "aria-labelledby": "discard-title" },
    h("h1", { id: "discard-title" }, "Discard your current answer?"),
    h("p", {}, "It has not been scored or saved to Google Docs."),
    h(
      "form",
      { method: "dialog", className: "row" },
      h("button", { value: "keep", autofocus: true }, "Keep it"),
      h("button", { value: "discard", className: "danger" }, "Discard"),
    ),
  );
  return {
    element,
    ask() {
      element.returnValue = ""; // Esc sets no value, so clear the previous choice.
      element.showModal();
      return new Promise((resolve) =>
        element.addEventListener("close", () => resolve(element.returnValue === "discard"), {
          once: true,
        }),
      );
    },
  };
}
