import { test } from "node:test";
import assert from "node:assert/strict";
import { rng, dane } from "./pomoc.js";
import {
  sprawdzPytanie,
  sprawdzLekcje,
  ocenOdpowiedz,
  kluczPytania,
  gwiazdki,
  PROG_ZALICZENIA,
  poprawAkademie,
  stanRozdzialow,
  nastepnaLekcja,
  losujBossa,
  przyciskiNazw,
  poprawnaOdpowiedz,
  coDalej,
} from "../akademia-rdzen.js";

const rozdzialy = [
  { id: "r1", tytul: "A", lekcje: [{ id: "r1-l1" }, { id: "r1-l2" }], boss: { pula: [] } },
  { id: "r2", tytul: "B", lekcje: [{ id: "r2-l1" }], boss: { pula: [] } },
  { id: "r3", tytul: "C", lekcje: [{ id: "r3-l1" }], boss: { pula: [] } },
];

test("gwiazdki Bossa: 70% jedna, 85% dwie, 100% trzy", () => {
  assert.equal(PROG_ZALICZENIA, 70);
  assert.deepEqual([0, 69, 70, 84, 85, 99, 100].map(gwiazdki), [0, 0, 1, 1, 2, 2, 3]);
});

test("rozdział 1 zawsze otwarty; następny po Bossie ≥ 70%", () => {
  let s = stanRozdzialow(rozdzialy, { lekcje: {}, bossy: {} });
  assert.deepEqual(s.map((r) => r.otwarty), [true, false, false]);
  s = stanRozdzialow(rozdzialy, { lekcje: { "r1-l1": "2026-12-11" }, bossy: { r1: { procent: 60, gwiazdki: 0 } } });
  assert.deepEqual(s.map((r) => r.otwarty), [true, false, false]);
  assert.deepEqual([s[0].lekcjeZrobione, s[0].lekcjiRazem], [1, 2]);
  s = stanRozdzialow(rozdzialy, { lekcje: {}, bossy: { r1: { procent: 70, gwiazdki: 1 } } });
  assert.deepEqual(s.map((r) => r.otwarty), [true, true, false]);
  assert.equal(s[0].gwiazdki, 1);
});

test("uszkodzone dane Akademii: czysty stan, rozdział 1 otwarty, gwiazdki najwyżej 3", () => {
  for (const zle of [null, 5, "x", [], { lekcje: 3, bossy: [] }, { bossy: { r1: { procent: 500, gwiazdki: 9 }, obcy: "?" } }]) {
    const a = poprawAkademie(zle);
    assert.ok(a.lekcje && typeof a.lekcje === "object" && a.bossy && typeof a.bossy === "object");
    const s = stanRozdzialow(rozdzialy, zle);
    assert.equal(s[0].otwarty, true);
    for (const r of s) assert.ok(r.gwiazdki >= 0 && r.gwiazdki <= 3);
  }
  assert.deepEqual(poprawAkademie({ bossy: { r1: { procent: 500, gwiazdki: 9 } } }).bossy.r1, { procent: 100, gwiazdki: 3 });
});

test("następna lekcja: pierwsza niezrobiona w otwartych rozdziałach", () => {
  assert.deepEqual(nastepnaLekcja(rozdzialy, { lekcje: {}, bossy: {} }), { rozdzial: "r1", lekcja: "r1-l1" });
  assert.deepEqual(nastepnaLekcja(rozdzialy, { lekcje: { "r1-l1": "2026-12-11" }, bossy: {} }), { rozdzial: "r1", lekcja: "r1-l2" });
  assert.deepEqual(nastepnaLekcja(rozdzialy, { lekcje: { "r1-l1": "x", "r1-l2": "x" }, bossy: {} }), { rozdzial: "r1", lekcja: null, boss: true });
  assert.deepEqual(nastepnaLekcja(rozdzialy, { lekcje: { "r1-l1": "x", "r1-l2": "x" }, bossy: { r1: { procent: 90, gwiazdki: 2 } } }), { rozdzial: "r2", lekcja: "r2-l1" });
});

test("pytania: poprawne przechodzą, złe dają błędy", () => {
  const dobre = [
    { typ: "wybor", tekst: "?", opcje: ["a", "b"], dobra: 1 },
    { typ: "nazwa", struna: 1, prog: 0 },
    { typ: "nuta", midi: 60 },
    { typ: "znajdz", klasa: 7, struna: 1, maxProg: 3 },
    { typ: "struna", numer: 3 },
    { typ: "prog", prog: 5 },
    { typ: "dzwiek", midi: 64 },
  ];
  for (const p of dobre) assert.deepEqual(sprawdzPytanie(p, dane), [], JSON.stringify(p));
  const zle = [
    { typ: "wybor", tekst: "?", opcje: ["a"], dobra: 0 },
    { typ: "wybor", tekst: "?", opcje: ["a", "b"], dobra: 2 },
    { typ: "nazwa", struna: 7, prog: 0 },
    { typ: "nuta", midi: 20 },
    { typ: "znajdz", klasa: 1, struna: 1, maxProg: 0 },
    { typ: "struna", numer: 0 },
    { typ: "nieznany" },
  ];
  for (const p of zle) assert.ok(sprawdzPytanie(p, dane).length > 0, JSON.stringify(p));
});

test("lekcja: kroki znanych typów z wymaganymi polami", () => {
  const lekcja = {
    id: "r1-l1",
    tytul: "T",
    kroki: [
      { typ: "wyjasnienie", tytul: "a", tekst: ["b"] },
      { typ: "pokaz", tytul: "a", tekst: ["b"], animacja: { rodzaj: "gryf", kolejno: [{ struna: 1, prog: 0 }] } },
      { typ: "sprobuj", pytanie: { typ: "struna", numer: 1 } },
      { typ: "test", pytania: [{ typ: "struna", numer: 2 }, { typ: "prog", prog: 1 }] },
    ],
  };
  assert.deepEqual(sprawdzLekcje(lekcja, dane), []);
  assert.ok(sprawdzLekcje({ ...lekcja, kroki: [] }, dane).length > 0);
  assert.ok(sprawdzLekcje({ ...lekcja, kroki: [{ typ: "wyjasnienie" }] }, dane).length > 0);
  assert.ok(sprawdzLekcje({ ...lekcja, kroki: [{ typ: "pokaz", tytul: "a", tekst: ["b"], animacja: { rodzaj: "gryf", kolejno: [{ struna: 9, prog: 0 }] } }] }, dane).length > 0);
});

test("lekcja: odnośnik w wyjaśnieniu prowadzi do ekranu aplikacji", () => {
  const z = (odnosnik) => sprawdzLekcje({ id: "r7-l4", tytul: "T", kroki: [{ typ: "wyjasnienie", tytul: "a", tekst: ["b"], odnosnik }] }, dane);
  assert.deepEqual(z({ adres: "#cwicz/sciezka/kotek", tekst: "Zagraj" }), []);
  assert.ok(z({ adres: "https://example.com", tekst: "Zagraj" }).length > 0);
  assert.ok(z({ adres: "#cwicz" }).length > 0);
  assert.ok(z("#cwicz").length > 0);
});

test("lekcja: litery nut na rysunku gryfu zgadzają się z dźwiękiem w tym miejscu", () => {
  const z = (litera) => sprawdzLekcje({ id: "r1-l1", tytul: "T", kroki: [{ typ: "wyjasnienie", tytul: "a", tekst: ["b"], ilustracja: { rodzaj: "gryf", kropki: [{ struna: 6, prog: 5, litera }] } }] }, dane);
  assert.deepEqual(z("A"), []);
  assert.deepEqual(z("a"), []);
  assert.deepEqual(z("5"), []);
  assert.ok(z("h").length > 0);
});

test("ocena odpowiedzi każdego typu", () => {
  assert.equal(ocenOdpowiedz({ typ: "wybor", opcje: ["a", "b"], dobra: 1 }, 1, dane), true);
  assert.equal(ocenOdpowiedz({ typ: "wybor", opcje: ["a", "b"], dobra: 1 }, 0, dane), false);
  assert.equal(ocenOdpowiedz({ typ: "nazwa", struna: 1, prog: 0 }, 4, dane), true);
  assert.equal(ocenOdpowiedz({ typ: "nazwa", struna: 1, prog: 1 }, 4, dane), false);
  assert.equal(ocenOdpowiedz({ typ: "nuta", midi: 60 }, 0, dane), true);
  assert.equal(ocenOdpowiedz({ typ: "dzwiek", midi: 61 }, 1, dane), true);
  const znajdzG = { typ: "znajdz", klasa: 7, struna: 1, maxProg: 3 };
  assert.equal(ocenOdpowiedz(znajdzG, { struna: 1, prog: 3 }, dane), true);
  assert.equal(ocenOdpowiedz(znajdzG, { struna: 2, prog: 8 }, dane), false, "inna struna");
  assert.equal(ocenOdpowiedz(znajdzG, { struna: 1, prog: 2 }, dane), false);
  assert.equal(ocenOdpowiedz({ typ: "struna", numer: 3 }, { struna: 3, prog: 7 }, dane), true);
  assert.equal(ocenOdpowiedz({ typ: "prog", prog: 5 }, { struna: 2, prog: 5 }, dane), true);
  assert.equal(ocenOdpowiedz({ typ: "prog", prog: 5, struna: 1 }, { struna: 2, prog: 5 }, dane), false);
  assert.equal(ocenOdpowiedz({ typ: "nazwa", struna: 1, prog: 0 }, null, dane), false);
});

test("klucz umiejętności pytania dla silnika postępu", () => {
  assert.equal(kluczPytania({ typ: "nazwa", struna: 2, prog: 1 }, null, dane), "miejsce:2-1");
  assert.equal(kluczPytania({ typ: "nuta", midi: 60 }, null, dane), "nuta:5:-");
  assert.equal(kluczPytania({ typ: "dzwiek", midi: 61 }, null, dane), "sluch:1");
  assert.equal(kluczPytania({ typ: "znajdz", klasa: 7, struna: 1, maxProg: 3 }, { struna: 1, prog: 3 }, dane), "miejsce:1-3");
  assert.equal(kluczPytania({ typ: "wybor", opcje: ["a", "b"], dobra: 0 }, 0, dane), null);
});

test("Boss: 10 różnych pytań z puli, deterministycznie dla ziarna", () => {
  const pula = Array.from({ length: 14 }, (_, i) => ({ typ: "struna", numer: (i % 6) + 1, id: i }));
  const a = losujBossa(pula, rng(1));
  assert.equal(a.length, 10);
  assert.equal(new Set(a.map((p) => p.id)).size, 10);
  assert.deepEqual(losujBossa(pula, rng(1)), a);
  assert.equal(losujBossa(pula.slice(0, 4), rng(1)).length, 4);
});

test("przyciski nazw: 7 naturalnych, 12 w rozdziale ze znakami albo gdy odpowiedź ma znak", () => {
  const klasy = (p, znaki) => przyciskiNazw(p, znaki, dane).map((x) => x.klasa);
  assert.deepEqual(klasy({ typ: "nazwa", struna: 1, prog: 0 }, false), [0, 2, 4, 5, 7, 9, 11]);
  assert.equal(klasy({ typ: "nazwa", struna: 1, prog: 0 }, true).length, 12);
  assert.equal(klasy({ typ: "nazwa", struna: 1, prog: 2 }, false).length, 12);
  assert.equal(przyciskiNazw({ typ: "nuta", midi: 61 }, true, dane)[1].przycisk, "cis / des");
});

test("poprawna odpowiedź opisana słowami dla każdego typu pytania", () => {
  assert.equal(poprawnaOdpowiedz({ typ: "wybor", tekst: "?", opcje: ["x", "y"], dobra: 1 }, dane), "y");
  assert.equal(poprawnaOdpowiedz({ typ: "nazwa", struna: 1, prog: 2 }, dane), "fis");
  assert.equal(poprawnaOdpowiedz({ typ: "nuta", midi: 63, zapis: "bemol" }, dane), "es");
  assert.equal(poprawnaOdpowiedz({ typ: "nuta", midi: 63 }, dane), "dis");
  assert.equal(poprawnaOdpowiedz({ typ: "dzwiek", midi: 64 }, dane), "e");
  assert.equal(poprawnaOdpowiedz({ typ: "znajdz", klasa: 9, struna: 6, maxProg: 12 }, dane), "a: struna 6, próg 5");
  assert.equal(poprawnaOdpowiedz({ typ: "struna", numer: 3 }, dane), "struna 3");
  assert.equal(poprawnaOdpowiedz({ typ: "prog", prog: 5 }, dane), "próg 5");
  assert.equal(poprawnaOdpowiedz({ typ: "prog", prog: 0, struna: 4 }, dane), "struna 4, próg 0");
});

test("co dalej: adres i nazwa następnego kroku w Akademii", () => {
  const rr = [
    { id: "r1", numer: 1, tytul: "A", lekcje: [{ id: "r1-l1", tytul: "Pierwsza" }], boss: { pula: [] } },
    { id: "r2", numer: 2, tytul: "B", lekcje: [{ id: "r2-l1", tytul: "Druga" }], boss: { pula: [] } },
  ];
  assert.deepEqual(coDalej(rr, {}), { adres: "#akademia/r1/r1-l1", tytul: "Pierwsza", rozdzial: rr[0], boss: false });
  assert.deepEqual(coDalej(rr, { lekcje: { "r1-l1": "2026-12-11" } }), { adres: "#akademia/r1/boss", tytul: "Boss rozdziału 1", rozdzial: rr[0], boss: true });
  assert.equal(coDalej(rr, { lekcje: { "r1-l1": "2026-12-11" }, bossy: { r1: { procent: 80, gwiazdki: 1 } } }).adres, "#akademia/r2/r2-l1");
  assert.equal(coDalej(rr, { lekcje: { "r1-l1": 1, "r2-l1": 1 }, bossy: { r1: { procent: 80 }, r2: { procent: 90 } } }), null);
});
