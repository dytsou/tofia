import { extensionPlatform } from "../platform/extension";
import { mountApp } from "../src/app/mountApp";

await mountApp(document.getElementById("app")!, extensionPlatform);
