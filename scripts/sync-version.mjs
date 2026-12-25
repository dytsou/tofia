/** Copy the version in the root package.json to the extension manifest. The userscript build reads it itself. */
import { readFileSync, writeFileSync } from "node:fs";

const root = new URL("../", import.meta.url);
const { version } = JSON.parse(readFileSync(new URL("package.json", root), "utf8"));
const file = new URL("extension/manifest.json", root);
const manifest = readFileSync(file, "utf8");
writeFileSync(file, manifest.replace(/("version": )"[^"]*"/, `$1"${version}"`));
