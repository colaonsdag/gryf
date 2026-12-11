import { test } from "node:test";
import assert from "node:assert/strict";
import { czyPlikAplikacji, zlozSw, skrotTresci } from "../narzedzia/publikuj-rdzen.mjs";

test("na liście wydania są tylko pliki aplikacji", () => {
  const tak = ["index.html", "app.js", "ekrany/start.js", "czcionki/nunito.woff2", "ikony/ikona-192.png", "dzwieki.json", "manifest.webmanifest", "style.css"];
  const nie = ["sw.js", "package.json", "testy/a.test.js", "narzedzia/publikuj.mjs", "docs/x.md", ".superpowers/sdd/x", "README.md", ".gitignore", "node_modules/a/b.js"];
  for (const p of tak) assert.equal(czyPlikAplikacji(p), true, p);
  for (const p of nie) assert.equal(czyPlikAplikacji(p), false, p);
});

test("projekt aplikacji na Androida nie trafia do pamięci strony", () => {
  for (const p of ["android/app/build.gradle", "www/index.html", "capacitor.config.json", "android/app/src/main/res/values/strings.xml"]) {
    assert.equal(czyPlikAplikacji(p), false, p);
  }
});

test("skrót zależy od treści i nazw plików", () => {
  const a = skrotTresci([["a.js", Buffer.from("1")]]);
  assert.match(a, /^[0-9a-f]{16}$/);
  assert.notEqual(a, skrotTresci([["a.js", Buffer.from("2")]]));
  assert.notEqual(a, skrotTresci([["b.js", Buffer.from("1")]]));
});

test("sw.js: nagłówek, stałe, rdzeń bez export, szablon", () => {
  const sw = zlozSw({ skrot: "abc", pliki: ["a.js", "index.html"], rdzen: "export const X = 1;\nexport function f() {}\n", szablon: "self.x = 1;\n" });
  assert.ok(sw.startsWith("// Wygenerowane przez narzedzia/publikuj.mjs. Nie edytuj.\n"));
  assert.ok(sw.includes('const SKROT = "abc";'));
  assert.ok(sw.includes('const PLIKI = ["a.js", "index.html"];'));
  assert.ok(sw.includes("const X = 1;\nfunction f() {}"));
  assert.ok(!sw.includes("export "));
  assert.ok(sw.trimEnd().endsWith("self.x = 1;"));
});
