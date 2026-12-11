import { test } from "node:test";
import assert from "node:assert/strict";
import { czyAplikacjaAndroid, skrotZSw, czyPokazacAktualizacje } from "../telefon-rdzen.js";

test("aplikację na Androida poznajemy po znaczniku w napisie przeglądarki", () => {
  assert.equal(czyAplikacjaAndroid("Mozilla/5.0 (Linux; Android 14) Chrome/140 Mobile GryfAplikacja"), true);
  assert.equal(czyAplikacjaAndroid("Mozilla/5.0 (Linux; Android 14) Chrome/140 Mobile"), false);
  assert.equal(czyAplikacjaAndroid(undefined), false);
});

test("skrót wersji odczytany z sw.js", () => {
  assert.equal(skrotZSw('// Wygenerowane\nconst SKROT = "0123456789abcdef";\nconst PLIKI = [];'), "0123456789abcdef");
  assert.equal(skrotZSw("<html>404</html>"), null);
  assert.equal(skrotZSw(null), null);
});

test("komunikat o nowej wersji: tylko gdy skróty się różnią i tej wersji jeszcze nie odłożono", () => {
  assert.equal(czyPokazacAktualizacje({ lokalny: "aaa", zdalny: "bbb", odlozony: null }), true);
  assert.equal(czyPokazacAktualizacje({ lokalny: "aaa", zdalny: "aaa", odlozony: null }), false);
  assert.equal(czyPokazacAktualizacje({ lokalny: "aaa", zdalny: "bbb", odlozony: "bbb" }), false);
  assert.equal(czyPokazacAktualizacje({ lokalny: "aaa", zdalny: "ccc", odlozony: "bbb" }), true);
  assert.equal(czyPokazacAktualizacje({ lokalny: null, zdalny: "bbb", odlozony: null }), false);
  assert.equal(czyPokazacAktualizacje({ lokalny: "aaa", zdalny: null, odlozony: null }), false);
});
