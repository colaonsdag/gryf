import { test } from "node:test";
import assert from "node:assert/strict";
import { nowyProfil } from "../magazyn-rdzen.js";
import {
  kluczDnia, dodajDni, roznicaDni, kluczTygodnia, mnoznikSerii, punktyZaOdpowiedz, zastosujOdpowiedz, zastosujUkonczenie,
  opanowanie, wagaPowtorki, ranga, RANGI, ODZNAKI, postepDnia, doPowtorki, seriaAktualna, INTERWALY_DNI,
} from "../postep-rdzen.js";

const profil = () => nowyProfil({ id: "a", imie: "Ola", teraz: 0 });
const odp = (p, o) => zastosujOdpowiedz(p, { umiejetnosc: "miejsce:1-0", dobrze: true, czasMs: 5000, trudnosc: "latwy", seria: 0, dzis: "2026-12-11", ...o });

test("klucz dnia według czasu lokalnego", () => {
  assert.equal(kluczDnia(new Date(2026, 11, 31, 23, 59)), "2026-12-31");
  assert.equal(kluczDnia(new Date(2027, 0, 1, 0, 1)), "2027-01-01");
  assert.equal(dodajDni("2026-12-31", 1), "2027-01-01");
  assert.equal(dodajDni("2026-03-28", 2), "2026-03-30");
  assert.equal(roznicaDni("2026-12-30", "2027-01-02"), 3);
  assert.equal(kluczTygodnia("2026-12-11"), kluczTygodnia("2026-12-07"));
  assert.notEqual(kluczTygodnia("2026-12-13"), kluczTygodnia("2026-12-14"));
});

test("punkty za odpowiedź", () => {
  assert.equal(punktyZaOdpowiedz({ dobrze: true, trudnosc: "trudny", seria: 10, czasMs: 1500 }), 135);
  assert.equal(punktyZaOdpowiedz({ dobrze: true, trudnosc: "latwy", seria: 0, czasMs: 5000 }), 10);
  assert.equal(punktyZaOdpowiedz({ dobrze: true, trudnosc: "sredni", seria: 5, czasMs: 3000 }), 48);
  assert.equal(punktyZaOdpowiedz({ dobrze: false, trudnosc: "trudny", seria: 10, czasMs: 100 }), 0);
  assert.deepEqual([0, 4, 5, 9, 10, 30].map(mnoznikSerii), [1, 1, 2, 2, 3, 3]);
});

test("powtórki: pudełka Leitnera i terminy", () => {
  assert.deepEqual(INTERWALY_DNI, [0, 1, 2, 4, 8, 16]);
  let { profil: p, punkty } = odp(profil(), {});
  assert.equal(punkty, 10);
  assert.equal(p.punkty, 10);
  assert.deepEqual(p.umiejetnosci["miejsce:1-0"], { pudelko: 1, termin: "2026-12-12", dobrze: 1, zle: 0, ostatnio: "2026-12-11" });
  // Pudełko rośnie tylko w dniu terminu albo po nim.
  let dzien = "2026-12-12";
  for (let i = 0; i < 6; i++) {
    p = odp(p, { dzis: dzien }).profil;
    dzien = p.umiejetnosci["miejsce:1-0"].termin;
  }
  assert.equal(p.umiejetnosci["miejsce:1-0"].pudelko, 5);
  p = odp(p, { dobrze: false, dzis: dzien }).profil;
  assert.equal(p.umiejetnosci["miejsce:1-0"].pudelko, 1);
  assert.equal(p.umiejetnosci["miejsce:1-0"].termin, dzien);
});

test("dobre odpowiedzi przed terminem nie przesuwają pudełka (bez wkuwania w jeden dzień)", () => {
  let p = profil();
  for (let i = 0; i < 5; i++) p = odp(p, {}).profil;
  assert.deepEqual(p.umiejetnosci["miejsce:1-0"], { pudelko: 1, termin: "2026-12-12", dobrze: 5, zle: 0, ostatnio: "2026-12-11" });
  assert.ok(opanowanie(p.umiejetnosci["miejsce:1-0"]) < 0.7);
});

test("odpowiedź nie zmienia profilu wejściowego", () => {
  const p = profil();
  odp(p, {});
  assert.equal(p.punkty, 0);
  assert.deepEqual(p.umiejetnosci, {});
});

test("opanowanie i waga powtórki", () => {
  assert.equal(opanowanie(undefined), 0);
  assert.equal(opanowanie({ pudelko: 5, dobrze: 4, zle: 0 }), 1);
  assert.ok(Math.abs(opanowanie({ pudelko: 0, dobrze: 1, zle: 1 }) - 0.15) < 1e-9);
  assert.equal(wagaPowtorki(undefined, "2026-12-11"), 3);
  assert.equal(wagaPowtorki({ pudelko: 2, termin: "2026-12-08" }, "2026-12-11"), 7);
  assert.equal(wagaPowtorki({ pudelko: 2, termin: "2026-11-01" }, "2026-12-11"), 10);
  assert.equal(wagaPowtorki({ pudelko: 3, termin: "2026-12-20" }, "2026-12-11"), 0.25);
});

test("rangi", () => {
  assert.equal(RANGI.length, 7);
  assert.equal(ranga(0).nazwa, "Adept");
  assert.equal(ranga(299).indeks, 0);
  const r = ranga(1500);
  assert.equal(r.nazwa, "Grajek");
  assert.equal(r.nastepna.nazwa, "Muzyk");
  assert.equal(r.doNastepnej, 1000);
  assert.equal(ranga(99999).nastepna, null);
});

test("awans na rangę i cel dnia to nagrody", () => {
  const p = profil();
  p.punkty = 295;
  const { nagrody } = odp(p, {});
  assert.ok(nagrody.some((n) => n.rodzaj === "ranga" && n.indeks === 1));
  const q = profil();
  q.dni["2026-12-11"] = { punkty: 95, odpowiedzi: 9, dobre: 9, ms: 0 };
  assert.ok(odp(q, {}).nagrody.some((n) => n.rodzaj === "cel"));
  const r = profil();
  r.dni["2026-12-11"] = { punkty: 120, odpowiedzi: 9, dobre: 9, ms: 0 };
  assert.ok(!odp(r, {}).nagrody.some((n) => n.rodzaj === "cel"));
});

test("seria dni: kolejny dzień, wybaczona luka, druga luka w tygodniu zeruje", () => {
  let p = odp(profil(), { dzis: "2026-12-07" }).profil;
  assert.equal(p.seria.dlugosc, 1);
  p = odp(p, { dzis: "2026-12-07" }).profil;
  assert.equal(p.seria.dlugosc, 1);
  p = odp(p, { dzis: "2026-12-08" }).profil;
  assert.equal(p.seria.dlugosc, 2);
  p = odp(p, { dzis: "2026-12-10" }).profil; // luka 9.12 wybaczona
  assert.equal(p.seria.dlugosc, 3);
  p = odp(p, { dzis: "2026-12-12" }).profil; // druga luka w tym samym tygodniu
  assert.equal(p.seria.dlugosc, 1);
  assert.equal(p.seria.najdluzsza, 3);
  p = odp(p, { dzis: "2026-12-13", dobrze: false }).profil; // zła odpowiedź nie liczy dnia
  assert.equal(p.seria.ostatniDzien, "2026-12-12");
});

test("seria widoczna dziś", () => {
  const p = profil();
  p.seria = { dlugosc: 5, najdluzsza: 5, ostatniDzien: "2026-12-09", ochrona: null };
  assert.equal(seriaAktualna(p, "2026-12-10"), 5);
  assert.equal(seriaAktualna(p, "2026-12-11"), 5);
  assert.equal(seriaAktualna(p, "2026-12-12"), 0);
});

test("odznaka przyznana raz", () => {
  assert.ok(ODZNAKI.length >= 12);
  let p = profil();
  let zdobyte = 0;
  for (let i = 0; i < 12; i++) {
    const w = odp(p, { umiejetnosc: `miejsce:1-${i}` });
    p = w.profil;
    zdobyte += w.nagrody.filter((n) => n.rodzaj === "odznaka" && n.id === "pierwsze-kroki").length;
  }
  assert.equal(zdobyte, 1);
  assert.equal(p.odznaki["pierwsze-kroki"], "2026-12-11");
});

test("premia za ukończenie rośnie z wynikiem; runda bez dobrej odpowiedzi nie daje premii", () => {
  const u = { rodzaj: "quiz", id: "nazwa.trudny", trudnosc: "trudny", maks: 10, czas: 30, punkty: 0, dzis: "2026-12-11" };
  assert.equal(zastosujUkonczenie(profil(), { ...u, wynik: 0 }).profil.punkty, 0);
  assert.equal(zastosujUkonczenie(profil(), { ...u, wynik: 3 }).profil.punkty, 2 * 3 * 3);
  assert.equal(zastosujUkonczenie(profil(), { ...u, wynik: 9 }).profil.punkty, 2 * 9 * 3);
  assert.equal(zastosujUkonczenie(profil(), { ...u, wynik: 10 }).profil.punkty, (20 + 30) * 3);
});

test("ukończenie rundy: rekord, premia i odznaka bez pomyłki", () => {
  const u = { rodzaj: "quiz", id: "nutka.trudny", trudnosc: "trudny", wynik: 10, maks: 10, czas: 30, punkty: 300, dzis: "2026-12-11" };
  const { profil: p, nagrody } = zastosujUkonczenie(profil(), u);
  assert.deepEqual(p.rekordy["nutka.trudny"], { wynik: 10, czas: 30, punkty: 300 });
  assert.equal(p.punkty, (20 + 30) * 3);
  assert.ok(nagrody.some((n) => n.rodzaj === "rekord"));
  assert.ok(nagrody.some((n) => n.rodzaj === "odznaka" && n.id === "bez-pomylki"));
  assert.ok(nagrody.some((n) => n.rodzaj === "odznaka" && n.id === "blyskawica"));
  const gorszy = zastosujUkonczenie(p, { ...u, wynik: 8 });
  assert.equal(gorszy.profil.rekordy["nutka.trudny"].wynik, 10);
  assert.ok(!gorszy.nagrody.some((n) => n.rodzaj === "rekord"));
});

test("dzień: postęp celu i lista do powtórki", () => {
  const p = profil();
  p.dni["2026-12-11"] = { punkty: 50, odpowiedzi: 5, dobre: 5, ms: 0 };
  assert.deepEqual(postepDnia(p, "2026-12-11"), { punkty: 50, cel: 100, procent: 50, gotowe: false });
  p.umiejetnosci = {
    "miejsce:1-0": { pudelko: 3, termin: "2026-12-20", dobrze: 3, zle: 0, ostatnio: null },
    "miejsce:1-1": { pudelko: 1, termin: "2026-12-01", dobrze: 1, zle: 3, ostatnio: null },
    "miejsce:1-3": { pudelko: 2, termin: "2026-12-10", dobrze: 2, zle: 0, ostatnio: null },
  };
  assert.deepEqual(doPowtorki(p, "2026-12-11", 5), ["miejsce:1-1", "miejsce:1-3"]);
});

test("tydzień ISO na przełomie lat", () => {
  assert.equal(kluczTygodnia("2026-12-31"), "2026-W53");
  assert.equal(kluczTygodnia("2027-01-01"), "2026-W53");
  assert.equal(kluczTygodnia("2026-01-01"), "2026-W01");
  assert.equal(kluczTygodnia("2024-12-30"), "2025-W01");
  assert.equal(kluczTygodnia("2026-12-11"), "2026-W50");
});
