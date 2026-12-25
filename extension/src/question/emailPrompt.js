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

const valueOf = (line = "", name) =>
  line.toLowerCase().startsWith(name) ? line.slice(name.length).trim() : "";

/**
 * @param {string} prompt
 * @returns {{ to: string, subject: string, body: string }} empty `to` and `subject` when not given
 */
export function splitEmailPrompt(prompt) {
  const [toLine, ...rest] = prompt.split("\n");
  const subjectAt = rest.findIndex((line) => line.trim());
  const to = valueOf(toLine, "to:");
  const subject = valueOf(rest[subjectAt], "subject:");
  const body = rest.slice(subjectAt + 1).join("\n").trim();
  return to && subject && body ? { to, subject, body } : { to: "", subject: "", body: prompt };
}
