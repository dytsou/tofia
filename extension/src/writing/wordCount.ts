/** Match frontend Practice / typingStats word count. */
export function countWords(text: string | null | undefined) {
  const trimmed = String(text ?? "").trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}
