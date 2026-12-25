/** Bundle the shared app and the userscript adapter into one installable file. */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { assetLoaders } from "../../extension/assetLoaders.mjs";

const here = (path) => fileURLToPath(new URL(path, import.meta.url));
const url =
  "https://raw.githubusercontent.com/dytsou/tofia/main/userscripts/gdocs-writing-practice/toefl-writing-practice.user.js";

const { version } = JSON.parse(readFileSync(here("../../package.json"), "utf8"));

// @name and @namespace identify the installed script: changing them breaks updates.
const header = `// ==UserScript==
// @name         TOEFL Writing Practice (Google Docs)
// @namespace    https://github.com/dytsou/toefl_assistant
// @version      ${version}
// @description  Tofia: practice TOEFL Speaking and Writing in a test-like interface, score with Gemini, save to the Doc
// @author       dytsou
// @match        https://docs.google.com/document/*
// @grant        GM_xmlhttpRequest
// @grant        GM_getValue
// @grant        GM_setValue
// @connect      generativelanguage.googleapis.com
// @connect      docs.google.com
// @connect      googleusercontent.com
// @run-at       document-idle
// @noframes
// @updateURL    ${url}
// @downloadURL  ${url}
// ==/UserScript==

/*
${readFileSync(here("../../extension/src/speaking/avatar/NOTICE.md"), "utf8")}*/`;

await build({
  entryPoints: [here("main.js")],
  outfile: here("toefl-writing-practice.user.js"),
  bundle: true,
  minify: true, // saves about 1 MB
  loader: assetLoaders,
  format: "iife",
  target: "es2022",
  charset: "utf8",
  banner: { js: header },
});
