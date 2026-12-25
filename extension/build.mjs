/** Bundles the extension into dist/, the folder Chrome loads. */
import { cp, rm } from "node:fs/promises";
import { build } from "esbuild";
import { assetLoaders } from "./assetLoaders.mjs";

process.chdir(import.meta.dirname);
await rm("dist", { recursive: true, force: true });
await build({
  entryPoints: ["background.ts", "pages/practice.ts"],
  outdir: "dist",
  outbase: ".",
  bundle: true,
  splitting: true, // three.js is loaded only for the interview
  minify: true,
  format: "esm",
  target: "es2022",
  charset: "utf8",
  loader: assetLoaders,
});
for (const file of ["manifest.json", "icons", "pages/practice.html", "pages/page.css"]) {
  await cp(file, `dist/${file}`, { recursive: true });
}
await cp("src/speaking/avatar/NOTICE.md", "dist/NOTICE.md"); // its license asks for this
