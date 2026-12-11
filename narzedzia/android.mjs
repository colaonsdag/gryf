// Składa folder www/ dla aplikacji na Androida: te same pliki co strona (lista z gita) plus sw.js,
// z którego aplikacja czyta swoją wersję. Uruchom: npm run android (potem Capacitor kopiuje www/ do projektu android/).
import { cpSync, mkdirSync, rmSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { czyPlikAplikacji } from "./publikuj-rdzen.mjs";

const korzen = join(dirname(fileURLToPath(import.meta.url)), "..");
const www = join(korzen, "www");
const pliki = execFileSync("git", ["ls-files", "--cached"], { cwd: korzen, encoding: "utf8" })
  .split("\n")
  .filter(Boolean)
  .filter(czyPlikAplikacji);
rmSync(www, { recursive: true, force: true });
for (const p of [...pliki, "sw.js"]) {
  mkdirSync(dirname(join(www, p)), { recursive: true });
  cpSync(join(korzen, p), join(www, p));
}
console.log(`www/: ${pliki.length + 1} plików`);
