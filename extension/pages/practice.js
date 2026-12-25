import { extensionPlatform } from "../platform/extensionPlatform.js";
import { mountApp } from "../src/app/mountApp.js";

await mountApp(document.getElementById("app"), extensionPlatform);
