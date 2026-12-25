import { h } from "./dom";

interface Words {
  title: string;
  text: string;
  /** Names the destructive button. */
  confirm: string;
}

export function confirmDialog({ title, text, confirm }: Words) {
  const form = h(
    "form",
    { method: "dialog", className: "row" },
    <button value="keep" autofocus>Keep it</button>,
    <button value="confirm" className="danger">{confirm}</button>,
  );
  const element = h("dialog", { ariaLabel: title }, <h1>{title}</h1>, <p>{text}</p>, form);
  return {
    element,
    ask() {
      element.showModal();
      // Not the close event: it comes late, and could answer the next question instead.
      return new Promise<boolean>((resolve) => {
        form.onsubmit = (event) =>
          resolve((event.submitter as HTMLButtonElement).value === "confirm");
        element.oncancel = () => resolve(false); // Esc
      });
    },
  };
}
