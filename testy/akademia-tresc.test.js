import { test } from "node:test";
import assert from "node:assert/strict";
import { dane } from "./pomoc.js";
import { ROZDZIALY } from "../akademia/index.js";
import { sprawdzLekcje, sprawdzPytanie, klasaPytania } from "../akademia-rdzen.js";

const wszystkieTeksty = (o) => (typeof o === "string" ? [o] : Array.isArray(o) ? o.flatMap(wszystkieTeksty) : o && typeof o === "object" ? Object.values(o).flatMap(wszystkieTeksty) : []);

test("siedem rozdziałów z unikalnymi id lekcji", () => {
  assert.equal(ROZDZIALY.length, 7);
  const id = ROZDZIALY.flatMap((r) => [r.id, ...r.lekcje.map((l) => l.id)]);
  assert.equal(new Set(id).size, id.length);
  for (const r of ROZDZIALY) {
    assert.ok(r.tytul && r.opis, r.id);
    assert.ok(r.lekcje.length >= 3 && r.lekcje.length <= 5, `${r.id}: ${r.lekcje.length} lekcji`);
    for (const l of r.lekcje) assert.ok(l.id.startsWith(`${r.id}-`), l.id);
  }
});

test("każda lekcja ma 4–9 poprawnych kroków, w tym przynajmniej jedno zadanie", () => {
  for (const r of ROZDZIALY) {
    for (const l of r.lekcje) {
      assert.deepEqual(sprawdzLekcje(l, dane), [], l.id);
      assert.ok(l.kroki.length >= 4 && l.kroki.length <= 9, `${l.id}: ${l.kroki.length} kroków`);
      assert.ok(l.kroki.some((k) => k.typ === "sprobuj" || k.typ === "test"), `${l.id}: brak zadania`);
    }
  }
});

test("pula Bossa każdego rozdziału: co najmniej 12 poprawnych pytań", () => {
  for (const r of ROZDZIALY) {
    assert.ok(r.boss.pula.length >= 12, `${r.id}: ${r.boss.pula.length}`);
    for (const p of r.boss.pula) assert.deepEqual(sprawdzPytanie(p, dane), [], `${r.id}: ${JSON.stringify(p)}`);
  }
});

test("pytania z nazwą dźwięku: znaki chromatyczne tylko tam, gdzie zapowiedziane", () => {
  for (const r of ROZDZIALY) {
    const pytania = [...r.boss.pula, ...r.lekcje.flatMap((l) => l.kroki.flatMap((k) => (k.typ === "sprobuj" ? [k.pytanie] : k.typ === "test" ? k.pytania : [])))];
    for (const p of pytania) {
      const k = klasaPytania(p, dane);
      if (k !== null && dane.klasy[k].nazwa_b && !r.znaki) assert.fail(`${r.id}: dźwięk ze znakiem przed rozdziałem o znakach: ${JSON.stringify(p)}`);
    }
  }
});

test("teksty bez form rodzajowych czasowników i bez pustych zdań", () => {
  for (const r of ROZDZIALY) {
    for (const t of wszystkieTeksty(r)) {
      assert.doesNotMatch(t, /\p{L}(łeś|łaś|łbyś|łabyś)(?!\p{L})/u, `${r.id}: ${t}`);
      assert.doesNotMatch(t, /\s{2,}|\s[.,!?]/u, `${r.id}: odstępy w „${t}”`);
    }
  }
});
