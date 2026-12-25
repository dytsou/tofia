import { mountApp } from "../../extension/src/app/mountApp.js";
import { h } from "../../extension/src/shared/dom.js";
import { createUserscriptPlatform } from "./platform.js";

const FULL_SCREEN = { position: "fixed", inset: "0", zIndex: "2147483000" };
const LAUNCHER = {
  position: "fixed",
  top: "72px",
  right: "16px",
  zIndex: "2147482999",
  padding: "10px 16px",
  border: "0",
  borderRadius: "20px",
  background: "#0a6c74",
  color: "#fff",
  font: "700 14px Arial, sans-serif",
  cursor: "pointer",
};

/** Docs handles keys and clipboard events page-wide, so keep the practice's own events inside it. */
function isolateEvents(host) {
  for (const type of ["keydown", "keypress", "keyup", "copy", "cut", "paste"]) {
    host.addEventListener(type, (event) => event.stopPropagation());
  }
}

async function boot() {
  const host = h("div", { id: "toefl-practice", hidden: true });
  const launcher = h("button", { type: "button" }, "Tofia");
  Object.assign(host.style, FULL_SCREEN);
  Object.assign(launcher.style, LAUNCHER);
  const show = (open) => {
    host.hidden = !open;
    launcher.hidden = open;
  };
  launcher.addEventListener("click", () => show(true));
  isolateEvents(host);
  await mountApp(host, createUserscriptPlatform(), () => {
    show(false);
    launcher.focus();
  });
  document.body.append(launcher, host);
}

// Pages such as the Docs home list match the URL pattern too, but have no document.
if (/\/document\/(u\/\d+\/)?d\//.test(location.pathname)) {
  // Bundled as an IIFE, which cannot use top-level await.
  boot().catch((e) => console.error("[Tofia]", e)); // NOSONAR
}
