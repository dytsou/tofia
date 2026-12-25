export const PAGE_SIZE = 5;

/** One page of a list. `page` counts from 0, and stays on the last page when the list gets shorter. */
export function pageOf<T>(items: T[], page: number) {
  const pages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  const shown = Math.min(page, pages - 1);
  return { page: shown, pages, items: items.slice(shown * PAGE_SIZE, (shown + 1) * PAGE_SIZE) };
}
