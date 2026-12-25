/**
 * An email question starts with its To and Subject lines, so they are saved and
 * graded with the question. The writing screen shows them above the response.
 */

const oneLine = (text) => text.replace(/\s+/g, " ").trim();

/** Without a recipient and a subject it stays a plain question. */
export function joinEmailPrompt(to, subject, body) {
  if (!to.trim() || !subject.trim()) return body;
  return `To: ${oneLine(to)}\nSubject: ${oneLine(subject)}\n\n${body}`;
}

/**
 * @param {string} prompt
 * @returns {{ to: string, subject: string, body: string }} empty `to` and `subject` when not given
 */
export function splitEmailPrompt(prompt) {
  const match = prompt.match(/^To:[ \t]*(\S.*)\n+Subject:[ \t]*(\S.*)\n+([^]+)$/i);
  if (!match) return { to: "", subject: "", body: prompt };
  const [, to, subject, body] = match;
  return { to, subject, body };
}
