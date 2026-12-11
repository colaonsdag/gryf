import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";

// Prosty localStorage w pamięci, jak w przeglądarce.
const sklep = new Map();
globalThis.localStorage = {
  getItem: (k) => (sklep.has(k) ? sklep.get(k) : null),
  setItem: (k, v) => sklep.set(k, String(v)),
  removeItem: (k) => sklep.delete(k),
};
const { wczytajDokument, KLUCZ, KLUCZ_NIECZYTELNY } = await import("../magazyn.js");

beforeEach(() => sklep.clear());

test("nieczytelny zapis (np. z nowszej wersji) trafia do kopii zapasowej, zanim zostanie zastąpiony", () => {
  const obcy = JSON.stringify({ wersja: 99, profile: { x: { punkty: 5000 } } });
  sklep.set(KLUCZ, obcy);
  const { dokument, nowy } = wczytajDokument(0);
  assert.equal(sklep.get(KLUCZ_NIECZYTELNY), obcy);
  assert.equal(Object.keys(dokument.profile).length, 1);
  assert.equal(nowy, false, "to nie jest pierwsze uruchomienie");
});

test("pierwsze uruchomienie jest oznaczone jako nowe, kolejne już nie", () => {
  assert.equal(wczytajDokument(0).nowy, true);
  sklep.set(KLUCZ, JSON.stringify(wczytajDokument(0).dokument));
  const w = wczytajDokument(0);
  assert.equal(w.nowy, false);
  assert.equal(sklep.has(KLUCZ_NIECZYTELNY), false);
});
