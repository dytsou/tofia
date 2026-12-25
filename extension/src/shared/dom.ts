import type { PracticeState } from "../app/types";

type Tags = HTMLElementTagNameMap;
type Listeners = {
  [K in keyof HTMLElementEventMap as `on${Capitalize<K>}`]?: (event: HTMLElementEventMap[K]) => void;
};
/** Properties, attributes, or onEvent listeners. */
type Props<E> = Partial<Omit<E, "children" | "style" | keyof Listeners>> &
  Listeners & { [attribute: `aria-${string}` | `data-${string}`]: string };
type Child = Node | string | number | false | null | undefined | Child[];

function append(el: Element, children: Child[]) {
  for (const child of children) {
    if (Array.isArray(child)) append(el, child);
    else if (child !== false && child != null) el.append(child instanceof Node ? child : String(child));
  }
}

/**
 * Create an element. JSX compiles to this. Call it directly for an element that changes later,
 * because it knows the element's type and JSX does not.
 * Avoids innerHTML, which Google Docs can block with Trusted Types.
 */
export function h<T extends keyof Tags>(tag: T, props?: Props<Tags[T]> | null, ...children: Child[]): Tags[T] {
  const el = document.createElement(tag);
  for (const [name, value] of Object.entries(props ?? {})) {
    if (name.startsWith("on")) el.addEventListener(name.slice(2).toLowerCase(), value as EventListener);
    else if (name in el) Object.assign(el, { [name]: value });
    else el.setAttribute(name, String(value));
  }
  append(el, children);
  return el;
}

export declare namespace h {
  namespace JSX {
    type Element = HTMLElement;
    interface ElementChildrenAttribute {
      children: unknown;
    }
    type IntrinsicElements = { [T in keyof Tags]: Props<Tags[T]> & { children?: Child } };
  }
}

/** Skips unchanged text, so live regions are not announced again. */
export function setText(el: Element, text: string) {
  if (el.textContent !== text) el.textContent = text;
}

/** Submit handler that never navigates. */
export const onSubmit = (action: () => unknown) => (event: Event) => {
  event.preventDefault();
  action();
};

export interface Component {
  element: HTMLElement;
  update: (state: PracticeState) => void;
}
