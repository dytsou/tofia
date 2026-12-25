import { interviewerStyles } from "../speaking/interviewer";

/** Light only, like the test. */
export const styles = `
:host {
  --bar: #0b3b4c;
  --accent: #0a6c74;
  --surface: #ffffff;
  --raised: #eef3f5;
  --text: #1b1f22;
  --muted: #4d565c;
  --border: #6f7a80;
  --danger: #b3261e;
  color-scheme: light;
  accent-color: var(--accent);
  display: grid;
  grid-template-rows: minmax(0, 1fr) auto auto;
  background: var(--surface);
  color: var(--text);
  font: 1rem/1.5 Arial, Helvetica, sans-serif;
}
/* :host sets display, which would otherwise win over the hidden attribute. */
:host([hidden]) { display: none; }
* { box-sizing: border-box; }
[hidden] { display: none !important; }
h1, h2, h3, p, ul, fieldset { margin: 0; }
h1 { font-size: 1.125rem; }
h2 { font-size: 1.375rem; }
h3 { font-size: 1rem; }
p, output { display: block; overflow-wrap: anywhere; }
a { color: var(--accent); }
small, .muted { color: var(--muted); font-size: 0.875rem; }
.stack { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1rem; align-content: start; }
.row { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 0.5rem; }
.plain { list-style: none; padding: 0; }

button, textarea, input:not([type="radio"], [type="checkbox"]) {
  font: inherit;
  color: var(--text);
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 0.25rem;
  padding: 0.375rem 0.875rem;
  min-block-size: 2.5rem;
}
::placeholder { color: var(--muted); opacity: 1; }
button { cursor: pointer; font-weight: 700; }
button:hover:enabled { background: var(--raised); }
button.primary { background: var(--accent); border-color: var(--accent); color: #fff; }
button.danger { background: var(--danger); border-color: var(--danger); color: #fff; }
button:is(.primary, .danger):hover:enabled { filter: brightness(1.15); }
button:disabled { opacity: 0.5; cursor: not-allowed; }
:focus-visible { outline: 3px solid var(--accent); outline-offset: 2px; }
/* Focused by script on a screen change. Not a control, so it needs no ring. */
h1:focus-visible { outline: none; }
@media (pointer: coarse) { button { min-block-size: 3rem; } }
textarea, input:not([type="radio"], [type="checkbox"]) { inline-size: 100%; }
label { font-weight: 700; }
:user-invalid { border-color: var(--danger); }
summary { cursor: pointer; font-weight: 700; }
details[open] > summary { margin-block-end: 0.5rem; }
progress, audio { inline-size: 100%; }

.screens { display: grid; min-block-size: 0; }
.screens:has(> .doc:not([hidden])) { grid-template-columns: minmax(0, 1fr) minmax(0, 1.2fr); }
.doc { min-block-size: 0; border-inline-start: 1px solid var(--border); }
.doc iframe { display: block; inline-size: 100%; block-size: 100%; border: 0; }
@media (max-width: 64rem) {
  .screens:has(> .doc:not([hidden])) { grid-template-columns: minmax(0, 1fr); grid-template-rows: minmax(0, 1fr) minmax(0, 1fr); }
  .doc { border-inline-start: 0; border-block-start: 1px solid var(--border); }
}
.screen { display: grid; grid-template-rows: auto minmax(0, 1fr); min-block-size: 0; }
.topbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem 0.75rem;
  padding: 0.625rem 1.25rem;
  background: var(--bar);
  color: #fff;
}
.topbar .title { margin-inline-end: auto; }
.home { display: grid; padding: 0.5rem; color: #fff; background: none; border-color: transparent; }
.home:hover:enabled { background: rgb(255 255 255 / 0.15); }
.home svg { inline-size: 1.5rem; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
.topbar .section { font-size: 0.875rem; }
.topbar :focus-visible { outline-color: #fff; }
.topbar button.primary { border-color: #fff; }
.page { overflow: auto; padding: 2rem max(1.25rem, calc((100% - 52rem) / 2)); }
.clock { font-size: 1.125rem; font-weight: 700; font-variant-numeric: tabular-nums; }
.hideable { display: flex; align-items: center; gap: 0.625rem; }

.split { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); min-block-size: 0; }
.prompt { white-space: pre-wrap; overflow: auto; padding: 1.5rem; font-size: 1.0625rem; }
.prompt:focus-visible { outline-offset: -3px; }
.editor { display: grid; grid-template-rows: auto minmax(0, 1fr); gap: 0.5rem; padding: 1rem; background: var(--raised); min-block-size: 0; }
.toolbar { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 0.5rem; }
.pages { display: flex; justify-content: center; align-items: center; gap: 1rem; }
.tools { display: flex; flex-wrap: wrap; gap: 0.375rem; }
.sheet { display: flex; flex-direction: column; gap: 0.5rem; min-block-size: 0; }
.email { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 0.25rem 0.75rem; margin: 0; padding: 0.75rem 1rem; background: var(--surface); border: 1px solid var(--border); border-radius: 0.25rem; }
.email dt { font-weight: 700; }
.email dd { margin: 0; overflow-wrap: anywhere; }
#essay { flex: 1; min-block-size: 6lh; resize: none; padding: 1rem; font-size: 1.0625rem; }
@media (max-width: 48rem) {
  .split { grid-template-columns: minmax(0, 1fr); grid-template-rows: minmax(0, 2fr) minmax(0, 3fr); }
}

fieldset { border: 0; padding: 0; }
legend { padding: 0; margin-block-end: 0.75rem; font-size: 1.375rem; font-weight: 700; }
.tasks { display: grid; grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr)); gap: 0.75rem; }
.task { display: grid; justify-items: start; align-content: start; padding: 1rem; border: 1px solid var(--border); border-radius: 0.25rem; cursor: pointer; }
.task small { font-weight: 400; }
.task input { margin: 0 0 0.5rem; }
.task:has(:checked) { border-color: var(--accent); box-shadow: inset 0 0 0 2px var(--accent); background: var(--raised); }
.check { display: flex; align-items: center; gap: 0.5rem; min-block-size: 2rem; cursor: pointer; }
#custom { field-sizing: content; min-block-size: 6lh; max-block-size: 50vh; resize: vertical; }

.interview { display: grid; justify-items: center; align-content: center; gap: 2rem; }
.recording { display: grid; gap: 0.5rem; inline-size: min(30rem, 100%); text-align: center; font-size: 1.125rem; }
/* Keeps its space, so the picture does not jump when the answer starts. */
.recording.off { visibility: hidden; }

.polished { white-space: pre-wrap; }
.card { padding: 1rem; border-radius: 0.25rem; background: var(--raised); }
del { color: var(--danger); }
ins { text-decoration: none; font-weight: 700; }
.alert { padding: 0.75rem; border: 1px solid var(--danger); border-radius: 0.25rem; }
.notices { max-block-size: 40vh; overflow: auto; }
.notices:has(> :not([hidden], :empty)) { padding: 0.75rem 1.25rem; border-block-start: 1px solid var(--border); }
footer { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem 1rem; padding: 0.5rem 1.25rem; background: var(--raised); border-block-start: 1px solid var(--border); }
footer small { margin-inline: auto; }

dialog { inline-size: min(28rem, calc(100vw - 2rem)); padding: 1.5rem; border: 0; border-radius: 0.5rem; color: var(--text); }
dialog > * + * { margin-block-start: 1rem; }
dialog:modal { overscroll-behavior: contain; }
dialog::backdrop { background: rgb(0 0 0 / 0.5); overflow: hidden; overscroll-behavior: contain; }
${interviewerStyles}`;
