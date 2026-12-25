import { h } from "../shared/dom.js";

function errorItem({ type, incorrect, suggestion, explanation }) {
  return h(
    "li",
    {},
    h("strong", {}, type),
    h("p", {}, h("del", {}, incorrect), " → ", h("ins", {}, suggestion)),
    h("p", { className: "muted" }, explanation),
  );
}

const fold = (title, text) =>
  h("details", {}, h("summary", {}, title), h("p", { className: "polished" }, text));

function resultCard({ label, time, score, feedback, polished, errors, question, transcript, essay }) {
  const card = h(
    "article",
    { className: "card stack" },
    h("h3", {}, `${label}: ${score} / 5`),
    h("small", {}, time ?? ""),
    h("p", {}, feedback),
  );
  if (question) card.append(fold("Question", question));
  if (transcript) card.append(fold("Transcript", transcript));
  if (essay) card.append(fold("Your response", essay));
  if (polished) {
    const text = h("p", { className: "polished" }, polished);
    card.append(h("details", { open: true }, h("summary", {}, "Polished version"), text));
  }
  if (errors.length) {
    card.append(
      h(
        "details",
        { open: true },
        h("summary", {}, `Improvements (${errors.length})`),
        h("ul", { className: "plain stack" }, ...errors.map(errorItem)),
      ),
    );
  }
  return card;
}

/** @returns {import("../shared/dom.js").Component} */
export function resultCards() {
  const element = h("div", { className: "stack" });
  let shown;
  return {
    element,
    update({ results }) {
      if (results === shown) return;
      shown = results;
      element.replaceChildren(...results.map(resultCard));
    },
  };
}
