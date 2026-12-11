import { test } from "node:test";
import assert from "node:assert/strict";
import {
  nowyStanEgzaminatora,
  krokEgzaminatora,
  ignoruj,
  porownaj,
  trybDla,
  nowyStanStroju,
  krokStroju,
} from "../egzaminator-rdzen.js";
import { szarpniecie, cisza, sklej, pomiaryZSygnalu } from "./sygnaly.js";
import { dane } from "./pomoc.js";

function przepusc(pomiary, { a4 = 440, stan = nowyStanEgzaminatora() } = {}) {
  const zdarzenia = [];
  let s = stan;
  for (const p of pomiary) {
    const w = krokEgzaminatora(s, p, { a4 });
    s = w.stan;
    zdarzenia.push(...w.zdarzenia);
  }
  return { stan: s, zdarzenia, nuty: zdarzenia.filter((z) => z.typ === "nuta") };
}

const sygnalNuty = (midi, opcje) => sklej(cisza(0.2), szarpniecie(midi, opcje), cisza(0.3));

test("każde miejsce gryfu do XII progu daje dokładnie jedną właściwą nutę", () => {
  const bledy = [];
  for (const m of dane.miejsca) {
    const { nuty } = przepusc(pomiaryZSygnalu(sygnalNuty(m.midi)));
    if (nuty.length !== 1 || nuty[0].midi !== m.midi) bledy.push(`${m.struna}-${m.prog}: ${nuty.map((n) => n.midi).join(",") || "brak"}`);
  }
  assert.deepEqual(bledy, []);
});

test("szum i rozstrojenie o 20 centów nie zmieniają rozpoznanej nuty", () => {
  const bledy = [];
  for (const m of dane.miejsca.filter((_, i) => i % 3 === 0)) {
    for (const centy of [-20, 20]) {
      const { nuty } = przepusc(pomiaryZSygnalu(sygnalNuty(m.midi, { centy, szum: 0.025 })));
      if (nuty.length !== 1 || nuty[0].midi !== m.midi) bledy.push(`${m.midi}@${centy}: ${nuty.map((n) => n.midi).join(",") || "brak"}`);
      else if (Math.abs(nuty[0].centy - centy) > 8) bledy.push(`${m.midi}@${centy}: centy ${nuty[0].centy}`);
    }
  }
  assert.deepEqual(bledy, []);
});

test("dwa szarpnięcia tej samej nuty to dwa zdarzenia", () => {
  const s = sklej(cisza(0.2), szarpniecie(57, { sekundy: 0.7 }), szarpniecie(57, { sekundy: 0.7 }), cisza(0.3));
  const { nuty, zdarzenia } = przepusc(pomiaryZSygnalu(s));
  assert.deepEqual(nuty.map((n) => n.midi), [57, 57]);
  assert.equal(zdarzenia.filter((z) => z.typ === "uderzenie").length, 2);
});

test("melodia legato: zmiana dźwięku bez ciszy daje nową nutę", () => {
  const s = sklej(cisza(0.2), szarpniecie(60, { sekundy: 0.5 }), szarpniecie(62, { sekundy: 0.5, glosnosc: 0.5 }), szarpniecie(64, { sekundy: 0.5, glosnosc: 0.4 }), cisza(0.3));
  const { nuty } = przepusc(pomiaryZSygnalu(s));
  assert.deepEqual(nuty.map((n) => n.midi), [60, 62, 64]);
});

test("cisza i sam szum nie dają żadnej nuty, a koniec dźwięku daje ciszę", () => {
  assert.equal(przepusc(pomiaryZSygnalu(cisza(1.5, { szum: 0.003 }))).nuty.length, 0);
  const { zdarzenia } = przepusc(pomiaryZSygnalu(sygnalNuty(64, { sekundy: 0.5 })));
  assert.equal(zdarzenia.at(-1).typ, "cisza");
});

test("silna druga harmoniczna nie zalicza złej oktawy w trybie dokładnym", () => {
  for (const midi of [40, 45, 50]) {
    const { nuty } = przepusc(pomiaryZSygnalu(sygnalNuty(midi, { harmoniczna2: 3 })));
    assert.deepEqual(nuty.map((n) => n.midi), [midi]);
    for (const n of nuty) assert.equal(porownaj(n.midi, midi + 12, "dokladnie"), false, `${midi} nie może zaliczyć ${midi + 12}`);
  }
});

test("dźwięk grany przez aplikację jest ignorowany do podanego czasu", () => {
  const pomiary = pomiaryZSygnalu(sygnalNuty(64));
  const stan = ignoruj(nowyStanEgzaminatora(), 1300);
  const { nuty } = przepusc(pomiary, { stan });
  assert.equal(nuty.length, 0);
  const potem = przepusc(pomiaryZSygnalu(sygnalNuty(59)).map((p) => ({ ...p, tMs: p.tMs + 1400 })), { stan: przepusc(pomiary, { stan }).stan });
  assert.deepEqual(potem.nuty.map((n) => n.midi), [59]);
});

test("ustawienie a¹ ze stroika przesuwa nazwy dźwięków", () => {
  const { nuty } = przepusc(pomiaryZSygnalu(sygnalNuty(57, { a4: 432 })), { a4: 432 });
  assert.deepEqual(nuty.map((n) => n.midi), [57]);
  assert.ok(Math.abs(nuty[0].centy) <= 5);
});

test("porównanie: dokładnie wymaga tej samej oktawy, nazwa nie", () => {
  assert.equal(porownaj(52, 64, "nazwa"), true);
  assert.equal(porownaj(52, 64, "dokladnie"), false);
  assert.equal(porownaj(64, 64, "dokladnie"), true);
  assert.equal(porownaj(53, 64, "nazwa"), false);
  assert.equal(porownaj(null, 64, "nazwa"), false);
  assert.equal(trybDla("latwy"), "nazwa");
  assert.equal(trybDla("sredni"), "dokladnie");
  assert.equal(trybDla("trudny"), "dokladnie");
});

test("trzy trafienia odstrojone w tę samą stronę o ponad 30 centów dają podpowiedź strojenia", () => {
  let s = nowyStanStroju();
  const kolejne = [35, 40, 33].map((c) => {
    const w = krokStroju(s, c);
    s = w.stan;
    return w.podpowiedz;
  });
  assert.deepEqual(kolejne, [false, false, true]);
  let t = nowyStanStroju();
  for (const c of [35, -40, 33]) t = krokStroju(t, c).stan;
  assert.equal(krokStroju(t, 10).podpowiedz, false);
});

test("pomiary zagłuszone dźwiękiem aplikacji są pomijane: brzęczyk nie daje nuty, a wybrzmiewająca struna nie liczy się drugi raz", () => {
  const hzA = 220;
  const struna = (t0, n) => Array.from({ length: n }, (_, i) => ({ hz: hzA, rms: 0.05 * Math.exp(-i / 40), tMs: t0 + i * 50 }));
  const przed = przepusc(struna(0, 6));
  assert.equal(przed.nuty.length, 1, "struna a daje jedną nutę");
  // Brzęczyk „źle” (207,7 Hz, głośny) w czasie, gdy aplikacja go gra.
  const brzeczyk = Array.from({ length: 8 }, (_, i) => ({ hz: 207.7, rms: 0.2, tMs: 300 + i * 50, zagluszony: true }));
  const wTrakcie = przepusc(brzeczyk, { stan: przed.stan });
  assert.deepEqual(wTrakcie.zdarzenia, [], "brzęczyk niczego nie zgłasza");
  const po = przepusc(struna(700, 6).map((p) => ({ ...p, rms: p.rms * 0.5 })), { stan: wTrakcie.stan });
  assert.deepEqual(po.nuty, [], "ta sama, wybrzmiewająca struna nie jest nową nutą");
});
