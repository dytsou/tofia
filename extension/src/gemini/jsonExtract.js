/**
 * Port of backend extractJsonObjectText.
 * @param {string} text
 * @returns {string}
 */
export function extractJsonObjectText(text) {
  // The outermost braces, which also drops any code fence around the object.
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end < start) {
    throw new Error(
      `Failed to parse AI response as JSON. Response: ${text.slice(0, 300)}`,
    );
  }
  return text.slice(start, end + 1);
}

/**
 * @param {string} text
 * @returns {unknown}
 */
export function parseJsonObject(text) {
  return JSON.parse(extractJsonObjectText(text));
}
