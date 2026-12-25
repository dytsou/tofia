import { h } from "./dom.js";

/**
 * A value the user can hide, like the clock and the word count in the test.
 * @param {string} name
 * @param {HTMLElement} value
 */
export function hideable(name, value) {
  const button = h("button", { type: "button" }, `Hide ${name}`);
  button.addEventListener("click", () => {
    value.hidden = !value.hidden;
    button.textContent = `${value.hidden ? "Show" : "Hide"} ${name}`;
  });
  return h("div", { className: "hideable" }, value, button);
}
