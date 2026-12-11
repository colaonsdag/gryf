// Rachunki publikacji: które pliki trafiają do pamięci telefonu i jak wygląda sw.js.
import { createHash } from "node:crypto";

const POMIJANE_FOLDERY = ["testy/", "narzedzia/", "docs/", "node_modules/", ".git/", ".superpowers/", ".github/", "android/", "www/"];
const POMIJANE_PLIKI = ["sw.js", "package.json", "package-lock.json", "capacitor.config.json"];

export function czyPlikAplikacji(sciezka) {
  if (POMIJANE_FOLDERY.some((f) => sciezka.startsWith(f))) return false;
  if (POMIJANE_PLIKI.includes(sciezka)) return false;
  const nazwa = sciezka.split("/").pop();
  if (nazwa.startsWith(".")) return false;
  if (nazwa.endsWith(".md")) return false;
  return true;
}

// pliki: tablica [ścieżka, Buffer] w stałej kolejności.
export function skrotTresci(pliki) {
  const h = createHash("sha256");
  for (const [sciezka, tresc] of pliki) {
    h.update(sciezka);
    h.update("\0");
    h.update(tresc);
    h.update("\0");
  }
  return h.digest("hex").slice(0, 16);
}

export function zlozSw({ skrot, pliki, rdzen, szablon }) {
  const bezEksportu = rdzen.replace(/^export /gm, "");
  return [
    "// Wygenerowane przez narzedzia/publikuj.mjs. Nie edytuj.",
    `const SKROT = ${JSON.stringify(skrot)};`,
    `const PLIKI = [${pliki.map((p) => JSON.stringify(p)).join(", ")}];`,
    "",
    bezEksportu.trimEnd(),
    "",
    szablon.trimEnd(),
    "",
  ].join("\n");
}
