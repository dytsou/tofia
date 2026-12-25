/**
 * Create an element. Avoids innerHTML, which Google Docs can block with Trusted Types.
 * @param {string} tag
 * @param {Record<string, any>} [props] properties, attributes, or onEvent listeners
 * @param {...(Node | string)} children
 */
export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [name, value] of Object.entries(props)) {
    if (name.startsWith("on")) el.addEventListener(name.slice(2).toLowerCase(), value);
    else if (name in el) el[name] = value;
    else el.setAttribute(name, value);
  }
  el.append(...children);
  return el;
}

/** Skips unchanged text, so live regions are not announced again. */
export function setText(el, text) {
  if (el.textContent !== text) el.textContent = text;
}

/** Submit handler that never navigates. */
export const onSubmit = (action) => (event) => {
  event.preventDefault();
  action();
};

/**
 * Every component is `{ element, update(state) }`.
 * @typedef {{ element: HTMLElement, update: (state: import("../app/practiceState.js").PracticeState) => void }} Component
 */
