/** Pairs each text segment with its position in the whole text, which makes a stable React key. */
export function withOffsets<T extends { text: string }>(
  segments: readonly T[],
): { segment: T; offset: number }[] {
  let next = 0;
  return segments.map((segment) => {
    const offset = next;
    next += segment.text.length;
    return { segment, offset };
  });
}
