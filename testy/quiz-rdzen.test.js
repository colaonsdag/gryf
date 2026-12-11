import { test } from "node:test";
import assert from "node:assert/strict";
import { rng, dane } from "./pomoc.js";
import { RODZAJE, DLUGOSC_RUNDY, losujRunde, kluczUmiejetnosci, przyciskiKlas, limitCzasu, kluczWyniku, sprawdz, nutaPytania } from "../quiz-rdzen.js";

test("runda ma 10 pytań i nigdy dwóch takich samych pod rząd", () => {
  for (const rodzaj of RODZAJE) {
    for (const t of ["latwy", "sredni", "trudny"]) {
      for (let z = 1; z <= 20; z++) {
        const r = losujRunde(rodzaj, t, dane, rng(z));
        assert.equal(r.length, DLUGOSC_RUNDY);
        for (let i = 1; i < r.length; i++) {
          assert.ok(kluczUmiejetnosci(r[i], dane) !== kluczUmiejetnosci(r[i - 1], dane) || r[i].midi !== r[i - 1].midi, `${rodzaj} ${t}`);
        }
      }
    }
  }
});

test("waga opanowania: słaba umiejętność trafia do rundy", () => {
  const waga = (k) => (k === "miejsce:6-3" ? 1000 : 1);
  for (let z = 1; z <= 50; z++) {
    const r = losujRunde("nazwa", "trudny", dane, rng(z), waga);
    assert.ok(r.some((p) => kluczUmiejetnosci(p, dane) === "miejsce:6-3"), `ziarno ${z}`);
  }
});

test("łatwy poziom: nuty bez znaków", () => {
  for (let z = 1; z <= 30; z++) {
    for (const p of losujRunde("nutka", "latwy", dane, rng(z))) assert.equal(nutaPytania(p, dane).znak, null);
  }
});

test("klucze umiejętności", () => {
  assert.equal(kluczUmiejetnosci({ rodzaj: "nutka", struna: 1, prog: 2, klasa: 6, zapis: "bemol" }, dane), "nuta:9:bemol");
  assert.equal(kluczUmiejetnosci({ rodzaj: "nutka", struna: 1, prog: 2, klasa: 6, zapis: "krzyzyk" }, dane), "nuta:8:krzyzyk");
  assert.equal(kluczUmiejetnosci({ rodzaj: "nutka", struna: 1, prog: 0, klasa: 4, zapis: "krzyzyk" }, dane), "nuta:7:-");
  assert.equal(kluczUmiejetnosci({ rodzaj: "nazwa", struna: 5, prog: 3, klasa: 0 }, dane), "miejsce:5-3");
  assert.equal(kluczUmiejetnosci({ rodzaj: "progi", struna: 5, prog: 3, klasa: 0 }, dane), "miejsce:5-3");
  assert.equal(kluczUmiejetnosci({ rodzaj: "dzwiek", struna: 2, prog: 1, klasa: 0 }, dane), "sluch:0");
});

test("przyciski, czas i klucz wyniku zależą od poziomu", () => {
  assert.equal(przyciskiKlas("nutka", "latwy", dane).length, 7);
  assert.equal(przyciskiKlas("nutka", "sredni", dane).length, 12);
  assert.equal(przyciskiKlas("dzwiek", "latwy", dane).length, 5);
  assert.equal(limitCzasu("trudny"), 5);
  assert.equal(limitCzasu("latwy"), 20);
  assert.equal(kluczWyniku("nutka", "sredni"), "nutka.sredni");
});

test("sprawdzanie odpowiedzi bez zmian", () => {
  assert.equal(sprawdz({ rodzaj: "nazwa", klasa: 4 }, 4), true);
  assert.equal(sprawdz({ rodzaj: "progi", struna: 2, prog: 1 }, { struna: 2, prog: 1 }), true);
  assert.equal(sprawdz({ rodzaj: "progi", struna: 2, prog: 1 }, null), false);
});

test("powtórka zostaje na poziomie ucznia: trudniejsze umiejętności czekają", async () => {
  const { rundaPowtorki, dopasujDoPoziomu } = await import("../quiz-rdzen.js");
  const klucze = ["miejsce:6-8", "nuta:8:krzyzyk", "sluch:4", "miejsce:1-1"];
  assert.deepEqual(dopasujDoPoziomu(klucze, "latwy", dane), ["sluch:4", "miejsce:1-1"]);
  assert.deepEqual(dopasujDoPoziomu(klucze, "trudny", dane), klucze);
  const { trudnosc, pytania } = rundaPowtorki(klucze, "latwy", dane, rng(3));
  assert.equal(trudnosc, "latwy");
  assert.equal(pytania.length, DLUGOSC_RUNDY);
  const wylosowane = pytania.map((p) => kluczUmiejetnosci(p, dane));
  assert.ok(wylosowane.includes("sluch:4") && wylosowane.includes("miejsce:1-1"));
  assert.ok(!wylosowane.includes("miejsce:6-8") && !wylosowane.includes("nuta:8:krzyzyk"));
  assert.equal(pytania.find((p) => kluczUmiejetnosci(p, dane) === "sluch:4").rodzaj, "dzwiek");
  const r = rundaPowtorki(klucze, "trudny", dane, rng(3));
  assert.equal(r.trudnosc, "trudny");
  for (const k of klucze) assert.ok(r.pytania.map((p) => kluczUmiejetnosci(p, dane)).includes(k), k);
  const r2 = rundaPowtorki([], "latwy", dane, rng(4));
  assert.equal(r2.trudnosc, "latwy");
  assert.equal(r2.pytania.length, DLUGOSC_RUNDY);
  assert.ok(new Set(r2.pytania.map((p) => p.rodzaj)).size >= 2);
});

