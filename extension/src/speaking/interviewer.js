/** Drawn interviewer who talks, listens, blinks and gestures. Stands in for the test's video. */

const SVG = "http://www.w3.org/2000/svg";

function s(tag, attributes, ...children) {
  const el = document.createElementNS(SVG, tag);
  for (const [name, value] of Object.entries(attributes)) el.setAttribute(name, value);
  el.append(...children);
  return el;
}
const shape = (d, fill, more = {}) => s("path", { d, fill, ...more });
const line = (d, stroke, width) =>
  s("path", { d, fill: "none", stroke, "stroke-width": width, "stroke-linecap": "round" });
const group = (name, ...children) => s("g", { class: name }, ...children);

const SKIN = "#d9a27e";
const SHADE = "#c48a66";
const HAIR = "#3b2a22";
const JACKET = "#24505f";
const SLEEVE = "#2f6274";

function room() {
  const books = ["#a65a3e", "#d0a546", "#4d7c78", "#8b6f8f", "#b9c4bd", "#a65a3e", "#4d7c78"];
  return s(
    "g",
    {},
    s("rect", { width: 480, height: 270, fill: "#dfe5e2" }),
    s("rect", { x: 24, y: 30, width: 104, height: 132, fill: "#bcd4de", stroke: "#fff", "stroke-width": 6 }),
    line("M76 30V162M24 96H128", "#fff", 4),
    ...books.map((fill, i) =>
      s("rect", { x: 352 + i * 14, y: 62 + (i % 3) * 5, width: 12, height: 48 - (i % 3) * 5, fill }),
    ),
    s("rect", { x: 340, y: 110, width: 122, height: 6, fill: "#9a7b5f" }),
  );
}

const body = () => [
  shape("M126 270C128 214 160 196 206 188H274C320 196 352 214 354 270Z", JACKET),
  shape("M208 186L240 246L272 186Z", "#f6f4ef"),
  shape("M206 187L196 208L236 262L240 246ZM274 187L284 208L244 262L240 246Z", "#1b3e4a"),
  shape("M220 158H260V190C254 204 226 204 220 190Z", SHADE),
];

const eye = (x) => [
  s("ellipse", { cx: x, cy: 106, rx: 8, ry: 5.5, fill: "#fff" }),
  s("circle", { cx: x, cy: 106, r: 4, fill: "#3a2a20" }),
];

function mouth() {
  return [
    group("lips", line("M227 142Q240 149 253 142", "#96483d", 3)),
    group(
      "speech",
      s("ellipse", { cx: 240, cy: 143, rx: 12, ry: 7, fill: "#6d2b26" }),
      shape("M231 139Q240 136 249 139L248 141H232Z", "#fff"),
    ),
  ];
}

const head = () =>
  group(
    "head",
    shape("M184 112C178 48 210 28 242 28C278 28 304 52 296 114C296 142 290 158 284 164H196C188 154 184 138 184 112Z", HAIR),
    shape("M198 98C198 64 214 54 240 54S282 64 282 98C282 144 262 168 240 168S198 144 198 98Z", SKIN),
    shape("M196 100C198 70 222 72 252 52C268 58 282 74 284 100C292 66 272 40 240 42C208 42 190 66 196 100Z", HAIR),
    group("brows", line("M213 94Q222 89 231 93M249 93Q258 89 267 94", HAIR, 3)),
    group("eyes", ...eye(222), ...eye(258)),
    line("M240 110L236 126Q240 129 245 126", SHADE, 2.5),
    ...mouth(),
  );

/** @param {1 | -1} inward direction of the thumb, toward the body's middle */
const hand = (side, x, inward) =>
  group(
    `hand ${side}`,
    line(`M${x - inward * 14} 310L${x} 262`, SLEEVE, 32),
    line(`M${x - 13} 252H${x + 13}`, "#f6f4ef", 7),
    line(`M${x + inward * 8} 238L${x + inward * 20} 226`, SKIN, 7),
    s("ellipse", { cx: x, cy: 234, rx: 13, ry: 15, fill: SKIN }),
    line(`M${x - 9} 226V212M${x - 3} 224V206M${x + 3} 224V207M${x + 9} 226V213`, SKIN, 5.5),
  );

/** @returns {import("../shared/dom.js").Component} */
export function interviewer() {
  const element = s(
    "svg",
    { class: "interviewer", viewBox: "0 0 480 270", role: "img", "aria-label": "Interviewer" },
    room(),
    group("person", ...body(), head()),
    hand("left", 168, 1),
    hand("right", 312, -1),
  );
  return {
    element,
    update({ interviewer: action }) {
      element.dataset.action = action;
    },
  };
}

export const interviewerStyles = `
.interviewer { display: block; inline-size: min(40rem, 100%); max-block-size: 55vh; border-radius: 0.25rem; }
.interviewer g { transform-box: fill-box; transform-origin: 50% 100%; }
.interviewer .speech { visibility: hidden; transform-origin: 50% 30%; }
.interviewer .hand { translate: 0 90px; transition: translate 0.6s ease; }
[data-action="talking"] .speech { visibility: visible; }
[data-action="talking"] .lips { visibility: hidden; }
@media (prefers-reduced-motion: no-preference) {
  .interviewer .person { animation: breathe 4s ease-in-out infinite alternate; }
  .interviewer .eyes { transform-origin: 50% 50%; animation: blink 4.6s infinite; }
  [data-action="talking"] .speech { animation: speak 0.62s ease-in-out infinite; }
  [data-action="talking"] .head { animation: talk 3.4s ease-in-out infinite; }
  [data-action="talking"] .brows { animation: raise 2.7s ease-in-out infinite; }
  [data-action="talking"] .hand.left { animation: gesture 5.2s ease-in-out infinite; }
  [data-action="talking"] .hand.right { animation: gesture 6.8s 1.4s ease-in-out infinite; }
  [data-action="listening"] .head { animation: listen 5s ease-in-out infinite; }
}
@keyframes breathe { to { transform: translateY(-1.5px) scaleY(1.006); } }
@keyframes blink { 0%, 94%, 100% { transform: none; } 97% { transform: scaleY(0.08); } }
@keyframes speak { 0%, 100% { transform: scale(0.8, 0.3); } 20% { transform: scale(1, 1); } 40% { transform: scale(0.7, 0.55); } 60% { transform: scale(1.1, 0.75); } 80% { transform: scale(0.85, 0.2); } }
@keyframes talk { 0%, 100% { transform: rotate(-1.2deg); } 30% { transform: rotate(1.4deg) translateY(1px); } 45% { transform: rotate(0.6deg) translateY(4px); } 70% { transform: rotate(1.8deg); } }
@keyframes raise { 0%, 60%, 100% { transform: none; } 75% { transform: translateY(-3px); } }
@keyframes gesture { 0%, 100% { translate: 0 90px; } 25% { translate: 0 6px; rotate: -5deg; } 40% { translate: 4px 14px; rotate: 6deg; } 55% { translate: -3px 4px; rotate: -3deg; } 75% { translate: 0 90px; } }
@keyframes listen { 0%, 100% { transform: rotate(2deg); } 40% { transform: rotate(2.6deg); } 48% { transform: rotate(2.2deg) translateY(5px); } 56% { transform: rotate(2.4deg); } 64% { transform: rotate(2.2deg) translateY(4px); } 72% { transform: rotate(2deg); } }
`;
