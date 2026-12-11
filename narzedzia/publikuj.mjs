// Generuje sw.js: lista plików aplikacji i skrót wersji. Uruchom: npm run publikuj
import { readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { czyPlikAplikacji, skrotTresci, zlozSw } from "./publikuj-rdzen.mjs";

const korzen = join(dirname(fileURLToPath(import.meta.url)), "..");
const sledzone = execFileSync("git", ["ls-files", "--cached"], { cwd: korzen, encoding: "utf8" })
  .split("\n")
  .filter(Boolean);
const pliki = [...new Set(sledzone)].filter(czyPlikAplikacji).sort();
// Tylko pliki dodane do gita: plik, którego nie ma w repozytorium, dałby 404 przy instalacji i zepsuł offline.
const niedodane = execFileSync("git", ["ls-files", "--others", "--exclude-standard"], { cwd: korzen, encoding: "utf8" })
  .split("\n")
  .filter(Boolean)
  .filter(czyPlikAplikacji);
if (niedodane.length) console.warn(`Uwaga: pliki aplikacji spoza gita (pominięte, dodaj je przez git add): ${niedodane.join(", ")}`);
const tresci = pliki.map((p) => [p, readFileSync(join(korzen, p))]);
const szablon = readFileSync(join(korzen, "narzedzia/sw-szablon.js"), "utf8").replace(/^\/\/.*\n\n/, "");
const sw = zlozSw({
  skrot: skrotTresci(tresci),
  pliki,
  rdzen: readFileSync(join(korzen, "sw-rdzen.js"), "utf8"),
  szablon,
});
writeFileSync(join(korzen, "sw.js"), sw);
console.log(`sw.js: ${pliki.length} plików, skrót ${skrotTresci(tresci)}`);
