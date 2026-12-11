import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { TRUDNOSCI, POZIOMY, sprawdzTrudnosc, miejscaPoziomu, klasySluchu } from "../trudnosc-rdzen.js";
import { nasluchuj, zglos } from "../zdarzenia.js";

const dane = JSON.parse(readFileSync(new URL("../dzwieki.json", import.meta.url)));

test("trzy poziomy z nazwami i mnożnikami", () => {
  assert.deepEqual(TRUDNOSCI, ["latwy", "sredni", "trudny"]);
  assert.deepEqual(TRUDNOSCI.map((t) => POZIOMY[t].nazwa), ["łatwy", "średni", "trudniejszy"]);
  assert.deepEqual(TRUDNOSCI.map((t) => POZIOMY[t].mnoznik), [1, 2, 3]);
  assert.deepEqual(TRUDNOSCI.map((t) => POZIOMY[t].czasS), [20, 10, 5]);
});

test("nieznany poziom to łatwy", () => {
  assert.equal(sprawdzTrudnosc("x"), "latwy");
  assert.equal(sprawdzTrudnosc(undefined), "latwy");
  assert.equal(sprawdzTrudnosc("trudny"), "trudny");
});

test("miejsca na gryfie dla poziomów", () => {
  const latwy = miejscaPoziomu("latwy", dane);
  assert.equal(latwy.length, 17);
  assert.ok(latwy.every((m) => m.prog <= 3 && m.nazwa_b === null));
  assert.equal(miejscaPoziomu("sredni", dane).length, 36);
  assert.equal(miejscaPoziomu("trudny", dane).length, 78);
});

test("klasy dźwięków do słuchania", () => {
  assert.deepEqual(klasySluchu("latwy"), [0, 2, 4, 5, 7]);
  assert.deepEqual(klasySluchu("sredni"), [0, 2, 4, 5, 7, 9, 11]);
  assert.equal(klasySluchu("trudny").length, 12);
});

test("szyna zdarzeń: błąd jednego słuchacza nie blokuje drugiego", () => {
  const odebrane = [];
  const w1 = nasluchuj("t", () => {
    throw new Error("x");
  });
  const w2 = nasluchuj("t", (d) => odebrane.push(d.n));
  const blad = console.error;
  console.error = () => {};
  zglos("t", { n: 1 });
  console.error = blad;
  w1();
  w2();
  zglos("t", { n: 2 });
  assert.deepEqual(odebrane, [1]);
});
