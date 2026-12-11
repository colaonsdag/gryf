import { test } from "node:test";
import assert from "node:assert/strict";
import { WERSJA, nowyProfil, migruj, eksportuj, importuj, MAKS_ROZMIAR_KOPII } from "../magazyn-rdzen.js";

const T = new Date(2026, 11, 11, 10, 0).getTime();

test("nowy profil ma wszystkie pola", () => {
  const p = nowyProfil({ id: "a", imie: "Ola", kolor: "morski", teraz: T });
  assert.equal(p.imie, "Ola");
  assert.equal(p.punkty, 0);
  assert.deepEqual(p.umiejetnosci, {});
  assert.equal(p.ustawienia.trudnosc, "latwy");
  assert.equal(p.ustawienia.celDnia, 100);
  assert.equal(p.seria.dlugosc, 0);
});

test("zepsute i obce dane dają czysty dokument", () => {
  for (const zle of [null, undefined, "{", "[]", "42", '{"wersja":99}', '{"wersja":1,"profile":5}', { wersja: 1, aktywny: "x", profile: {} }]) {
    const d = migruj(zle, {}, T);
    assert.equal(d.wersja, WERSJA);
    assert.equal(Object.keys(d.profile).length, 1, String(zle));
    assert.ok(d.profile[d.aktywny], String(zle));
  }
});

test("profil bez pól jest uzupełniany, złe wartości poprawiane", () => {
  const d = migruj(JSON.stringify({ wersja: 1, aktywny: "a", profile: { a: { id: "a", imie: "Jaś", punkty: -5, umiejetnosci: { "miejsce:1-0": { pudelko: 9 }, zly: 3 } } } }), {}, T);
  const p = d.profile.a;
  assert.equal(p.imie, "Jaś");
  assert.equal(p.punkty, 0);
  assert.equal(p.umiejetnosci["miejsce:1-0"].pudelko, 5);
  assert.equal(p.umiejetnosci.zly, undefined);
  assert.equal(p.ustawienia.trudnosc, "latwy");
  assert.deepEqual(p.dni, {});
});

test("aktywny profil, którego nie ma, zastępuje pierwszy istniejący", () => {
  const a = nowyProfil({ id: "a", imie: "A", kolor: "morski", teraz: T });
  const d = migruj({ wersja: 1, aktywny: "zz", profile: { a } }, {}, T);
  assert.equal(d.aktywny, "a");
});

test("dawne wyniki quizów przechodzą do rekordów", () => {
  const stare = { wyniki: { "nutka.4.10": { wynik: 9, czas: 30 }, "nutka.4.5": { wynik: 10, czas: 40 }, "dzwiek.1.20": { wynik: 7, czas: 50 }, "progi.3.10": { wynik: 8, czas: 20 }, smiec: 1 } };
  const p = Object.values(migruj(null, stare, T).profile)[0];
  assert.deepEqual(p.rekordy["nutka.trudny"], { wynik: 10, czas: 40, punkty: 0 });
  assert.deepEqual(p.rekordy["dzwiek.latwy"], { wynik: 7, czas: 50, punkty: 0 });
  assert.deepEqual(p.rekordy["progi.sredni"], { wynik: 8, czas: 20, punkty: 0 });
  assert.equal(Object.keys(p.rekordy).length, 3);
});

test("kopia: eksport i import tego samego profilu", () => {
  const p = nowyProfil({ id: "a", imie: "Ola", kolor: "morski", teraz: T });
  p.punkty = 1234;
  const w = importuj(eksportuj(p, T));
  assert.equal(w.ok, true);
  assert.equal(w.profil.punkty, 1234);
  assert.equal(w.profil.imie, "Ola");
});

test("kopia: obce, uszkodzone i za duże pliki są odrzucane", () => {
  assert.equal(importuj("nie json").ok, false);
  assert.equal(importuj(JSON.stringify({ format: "inny" })).ok, false);
  assert.equal(importuj(JSON.stringify({ format: "gryf-kopia", wersja: 1 })).ok, false);
  assert.equal(importuj(JSON.stringify({ format: "gryf-kopia", wersja: 99, profil: {} })).ok, false);
  assert.equal(importuj("x".repeat(MAKS_ROZMIAR_KOPII + 1)).ok, false);
  assert.match(importuj("nie json").blad, /plik/i);
});

test("aktywny wskazujący na odziedziczoną nazwę (np. toString) nie psuje startu", () => {
  const d = migruj(JSON.stringify({ wersja: WERSJA, aktywny: "toString", profile: { p1: {} } }), {}, 0);
  assert.equal(d.aktywny, "p1");
  const z = migruj(JSON.stringify({ wersja: WERSJA, aktywny: "__proto__", profile: { p1: {} } }), {}, 0);
  assert.equal(z.aktywny, "p1");
});

test("czytelność zapisu: tylko poprawny dokument tej wersji jest czytelny", async () => {
  const { czyCzytelny } = await import("../magazyn-rdzen.js");
  assert.equal(czyCzytelny(null), true, "brak zapisu to nie błąd");
  assert.equal(czyCzytelny(JSON.stringify(migruj(null, {}, 0))), true);
  for (const zly of ["{", "[]", JSON.stringify({ wersja: 99, profile: {} }), JSON.stringify({ wersja: WERSJA, profile: {} })]) {
    assert.equal(czyCzytelny(zly), false, zly);
  }
});
