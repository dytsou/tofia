import { h } from "./dom";

/** A value the user can hide, like the clock and the word count in the test. */
export function hideable(name: string, value: HTMLElement) {
  const button = h("button", { type: "button" }, `Hide ${name}`);
  button.addEventListener("click", () => {
    value.hidden = !value.hidden;
    button.textContent = `${value.hidden ? "Show" : "Hide"} ${name}`;
  });
  return (
    <div className="hideable">
      {value}
      {button}
    </div>
  );
}
