import type { Result } from "../app/types";
import { type Component, h } from "../shared/dom";
import type { AnswerError } from "./score";

const errorItem = ({ type, incorrect, suggestion, explanation }: AnswerError) => (
  <li>
    <strong>{type}</strong>
    <p>
      <del>{incorrect}</del>
      {" → "}
      <ins>{suggestion}</ins>
    </p>
    <p className="muted">{explanation}</p>
  </li>
);

const fold = (title: string, text: string | undefined, open = false) =>
  text ? (
    <details open={open}>
      <summary>{title}</summary>
      <p className="polished">{text}</p>
    </details>
  ) : null;

const resultCard = (result: Result) => (
  <article className="card stack">
    <h3>{`${result.label}: ${result.score} / 5`}</h3>
    <small>{result.time}</small>
    <p>{result.feedback}</p>
    {fold("Question", result.question)}
    {fold("Transcript", result.transcript)}
    {fold("Your response", result.essay)}
    {fold("Polished version", result.polished, true)}
    {result.errors.length > 0 && (
      <details open>
        <summary>{`Improvements (${result.errors.length})`}</summary>
        <ul className="plain stack">{result.errors.map(errorItem)}</ul>
      </details>
    )}
  </article>
);

export function resultCards(): Component {
  const element = <div className="stack" />;
  let shown: Result[] | undefined;
  return {
    element,
    update({ results }) {
      if (results === shown) return;
      shown = results;
      element.replaceChildren(...results.map(resultCard));
    },
  };
}
