export const CANONICAL_ERROR_TYPES = Object.freeze([
  "Grammar and Spelling",
  "Elaboration",
  "Tone and Social Conventions",
  "Adherence to Task",
  "Idiomatic Word Choice",
  "Relevance to Discussion",
]);

export const SPEAKING_ERROR_TYPES = Object.freeze([
  "Pronunciation and Intelligibility",
  "Fluency and Pausing",
  "Rhythm and Intonation",
  "Grammar and Word Choice",
  "Elaboration",
  "Idiomatic Word Choice",
  "Task Relevance and Content Development",
]);

/** @param {string} raw */
export function normalizeSpeakingErrorType(raw) {
  return SPEAKING_ERROR_TYPES.includes(raw) ? raw : "Elaboration";
}

/**
 * @param {unknown} raw
 * @returns {number}
 */
export function normalizeScore(raw) {
  const rawScore = Number(raw);
  const boundedScore = Math.min(
    5,
    Math.max(0, Number.isFinite(rawScore) ? rawScore : 0),
  );
  return Math.round(boundedScore * 2) / 2;
}

const ERROR_TYPE_ALIASES = {
  grammar: "Grammar and Spelling",
  spelling: "Grammar and Spelling",
  tone: "Tone and Social Conventions",
  "social conventions": "Tone and Social Conventions",
  adherence: "Adherence to Task",
  task: "Adherence to Task",
  "word choice": "Idiomatic Word Choice",
  idiomatic: "Idiomatic Word Choice",
  relevance: "Relevance to Discussion",
  "discussion relevance": "Relevance to Discussion",
};

/**
 * Same mapping as backend/src/lib/errorTypes.ts normalizeErrorType.
 * @param {string} raw
 * @returns {string}
 */
export function normalizeErrorType(raw) {
  const name = String(raw ?? "").trim().toLowerCase();
  return (
    CANONICAL_ERROR_TYPES.find((type) => type.toLowerCase() === name) ??
    ERROR_TYPE_ALIASES[name] ??
    "Elaboration"
  );
}

/**
 * @param {unknown} errors
 * @param {(raw: string) => string} normalizeType
 * @returns {{ type: string, incorrect: string, suggestion: string, explanation: string }[]}
 */
export function normalizeErrors(errors, normalizeType = normalizeErrorType) {
  if (!Array.isArray(errors)) return [];
  return errors.map((err) => {
    const e = err && typeof err === "object" ? err : {};
    return {
      type: normalizeType(/** @type {{type?: string}} */ (e).type ?? ""),
      incorrect: String(/** @type {{incorrect?: string}} */ (e).incorrect ?? ""),
      suggestion: String(
        /** @type {{suggestion?: string}} */ (e).suggestion ?? "",
      ),
      explanation: String(
        /** @type {{explanation?: string}} */ (e).explanation ?? "",
      ),
    };
  });
}

/**
 * @param {any} parsed Gemini JSON
 * @param {(raw: string) => string} [normalizeType]
 */
export function parseEvaluation(parsed, normalizeType) {
  // Without this, a missing score would be saved to the Doc as a real 0.
  if (parsed.score == null || !Number.isFinite(Number(parsed.score))) {
    throw new Error("Evaluation response missing score");
  }
  return {
    score: normalizeScore(parsed.score),
    feedback: String(parsed.feedback ?? ""),
    polished: String(parsed.polished ?? "").trim(),
    errors: normalizeErrors(parsed.errors, normalizeType),
  };
}
