// Testy charakteryzujące istniejące rdzenie: chronią działający kod przed regresją podczas przebudowy.
import { test } from "node:test";
import assert from "node:assert/strict";
import { czestotliwoscMidi, centyMiedzy, slowoPolton, mediana, najblizszaStruna, stanDobrze, STAN_DOBRZE_POCZATKOWY } from "../stroik-rdzen.js";
import { wykryjWysokosc } from "../wysokosc.js";
import { szarpnietaStruna } from "../struna.js";
import { liniePomocnicze, ySrodka } from "../pieciolinia-rdzen.js";
import { plikZAdresu, strategia, pamieciDoUsuniecia } from "../sw-rdzen.js";

test("częstotliwość a¹ i centy", () => {
  assert.equal(czestotliwoscMidi(69), 440);
  assert.ok(Math.abs(centyMiedzy(440 * 2 ** (1 / 12), 440) - 100) < 1e-9);
});

test("odmiana słowa półton", () => {
  assert.deepEqual([1, 2, 5, 12, 22].map(slowoPolton), ["półton", "półtony", "półtonów", "półtonów", "półtony"]);
});

test("mediana i najbliższa struna", () => {
  assert.equal(mediana([3, 1, 2]), 2);
  assert.equal(mediana([]), null);
  assert.equal(najblizszaStruna(112, [{ numer: 5, midi: 45 }, { numer: 6, midi: 40 }]).numer, 5);
});

test("„Dobrze” stroika dopiero po 500 ms", () => {
  let s = stanDobrze(STAN_DOBRZE_POCZATKOWY, 2, 0);
  assert.equal(s.dobrze, false);
  s = stanDobrze(s, 1, 499);
  assert.equal(s.dobrze, false);
  s = stanDobrze(s, 0, 500);
  assert.equal(s.dobrze, true);
});

test("wykrywanie wysokości szarpanej struny", () => {
  for (const hz of [82.41, 110, 196, 329.63]) {
    const probki = szarpnietaStruna(hz, 48000, 0.5).subarray(4800, 4800 + 4096);
    const wynik = wykryjWysokosc(probki, 48000);
    assert.ok(wynik !== null, `brak wyniku dla ${hz}`);
    assert.ok(Math.abs(centyMiedzy(wynik, hz)) < 5, `${hz} Hz → ${wynik}`);
  }
  assert.equal(wykryjWysokosc(new Float32Array(4096), 48000), null);
});

test("linie dodane pięciolinii", () => {
  assert.deepEqual(liniePomocnicze(10), [10]);
  assert.deepEqual(liniePomocnicze(13), [10, 12]);
  assert.deepEqual(liniePomocnicze(-2), [-2]);
  assert.deepEqual(liniePomocnicze(4), []);
  assert.equal(ySrodka(2), 0);
});

test("service worker: ścieżki i strategia", () => {
  assert.equal(plikZAdresu("https://x.pl/g/", "https://x.pl/g/"), "index.html");
  assert.equal(plikZAdresu("https://y.pl/g/a.js", "https://x.pl/g/"), null);
  assert.deepEqual(strategia({ metoda: "GET", adres: "https://x.pl/g/a.js", zakres: "https://x.pl/g/", pliki: ["a.js"] }), { zrodlo: "pamiec", plik: "a.js" });
  assert.deepEqual(strategia({ metoda: "POST", adres: "https://x.pl/g/a.js", zakres: "https://x.pl/g/", pliki: ["a.js"] }), { zrodlo: "siec" });
  assert.deepEqual(pamieciDoUsuniecia(["gryf-a", "gryf-b", "inne"], "gryf-b"), ["gryf-a"]);
});
