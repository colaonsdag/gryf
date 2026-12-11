import { test } from "node:test";
import assert from "node:assert/strict";
import { CZAS_BLITZU_MS, KARA_MS, nowyBlitz, krokBlitz, wynikBlitz, pozostalo, nowyPojedynek, ktoTeraz, odpowiedzPojedynek, koniecPojedynku, zwyciezca, punktyPojedynku } from "../gry-rdzen.js";

test("Blitz trwa 60 s; dobra odpowiedź liczy się, zła zabiera 2 s", () => {
  assert.equal(CZAS_BLITZU_MS, 60000);
  assert.equal(KARA_MS, 2000);
  let s = nowyBlitz("sredni", 1000);
  assert.equal(pozostalo(s, 1000), 60000);
  s = krokBlitz(s, { dobrze: true, tMs: 2000 });
  s = krokBlitz(s, { dobrze: true, tMs: 3000 });
  s = krokBlitz(s, { dobrze: false, tMs: 4000 });
  assert.equal(pozostalo(s, 4000), 60000 - 3000 - 2000);
  assert.deepEqual(wynikBlitz(s), { wynik: 2, bledy: 1, celnosc: 67, najdluzszaSeria: 2 });
});

test("Blitz: odpowiedź po czasie nie liczy się i kończy grę; czas nie spada poniżej zera", () => {
  let s = nowyBlitz("latwy", 0);
  s = krokBlitz(s, { dobrze: true, tMs: 59999 });
  assert.equal(s.skonczony, false);
  s = krokBlitz(s, { dobrze: true, tMs: 60000 });
  assert.equal(s.skonczony, true);
  assert.equal(wynikBlitz(s).wynik, 1);
  const po = krokBlitz(s, { dobrze: true, tMs: 60001 });
  assert.equal(wynikBlitz(po).wynik, 1, "po końcu nic się nie zmienia");
  assert.equal(pozostalo(s, 70000), 0);
  // Kara, która przekracza czas, kończy grę od razu.
  let k = nowyBlitz("latwy", 0);
  k = krokBlitz(k, { dobrze: false, tMs: 58500 });
  assert.equal(k.skonczony, true);
  assert.equal(pozostalo(k, 58500), 0);
});

test("Blitz bez odpowiedzi: celność 0, nie dzieli przez zero", () => {
  assert.deepEqual(wynikBlitz(nowyBlitz("trudny", 0)), { wynik: 0, bledy: 0, celnosc: 0, najdluzszaSeria: 0 });
});

test("Pojedynek: gracze na zmianę, po 5 pytań każdy", () => {
  let s = nowyPojedynek(["Ola", "Gość"]);
  const kolejnosc = [];
  while (!koniecPojedynku(s)) {
    kolejnosc.push(ktoTeraz(s));
    s = odpowiedzPojedynek(s, { dobrze: true, czasMs: 1000 });
  }
  assert.deepEqual(kolejnosc, [0, 1, 0, 1, 0, 1, 0, 1, 0, 1]);
  assert.equal(s.gracze[0].dobre, 5);
  assert.throws(() => odpowiedzPojedynek(s, { dobrze: true, czasMs: 0 }), /koniec/);
});

test("Pojedynek: szybsza dobra odpowiedź daje więcej punktów, zła zero", () => {
  assert.equal(punktyPojedynku({ dobrze: true, czasMs: 0 }), 20);
  assert.equal(punktyPojedynku({ dobrze: true, czasMs: 3500 }), 17);
  assert.equal(punktyPojedynku({ dobrze: true, czasMs: 60000 }), 10);
  assert.equal(punktyPojedynku({ dobrze: false, czasMs: 100 }), 0);
});

test("Pojedynek: zwycięzca po punktach, potem po dobrych odpowiedziach, potem po czasie; inaczej remis", () => {
  const z = (a, b) => zwyciezca({ gracze: [a, b] });
  assert.equal(z({ punkty: 50, dobre: 3, czasMs: 9 }, { punkty: 40, dobre: 4, czasMs: 1 }), 0);
  assert.equal(z({ punkty: 50, dobre: 3, czasMs: 9 }, { punkty: 50, dobre: 4, czasMs: 9 }), 1);
  assert.equal(z({ punkty: 50, dobre: 3, czasMs: 5 }, { punkty: 50, dobre: 3, czasMs: 9 }), 0);
  assert.equal(z({ punkty: 50, dobre: 3, czasMs: 5 }, { punkty: 50, dobre: 3, czasMs: 5 }), null);
});

test("Pojedynek: puste imiona dostają domyślne", () => {
  const s = nowyPojedynek(["  ", ""]);
  assert.deepEqual(s.gracze.map((g) => g.imie), ["Gracz 1", "Gracz 2"]);
});
