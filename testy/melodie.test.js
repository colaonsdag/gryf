import { test } from "node:test";
import assert from "node:assert/strict";
import { dane } from "./pomoc.js";
import { MELODIE, melodia, miejsceNuty } from "../melodie.js";
import { POZIOMY, TRUDNOSCI } from "../trudnosc-rdzen.js";

test("melodie: unikalne id, znany poziom, co najmniej 8 nut", () => {
  assert.equal(new Set(MELODIE.map((m) => m.id)).size, MELODIE.length);
  for (const m of MELODIE) {
    assert.ok(TRUDNOSCI.includes(m.poziom), m.id);
    assert.ok(m.nuty.length >= 8, m.id);
    assert.ok(m.tytul && m.opis, m.id);
  }
  for (const t of TRUDNOSCI) assert.ok(MELODIE.some((m) => m.poziom === t), `jest melodia na poziomie ${t}`);
  assert.equal(melodia(MELODIE[0].id), MELODIE[0]);
  assert.equal(melodia("nie-ma"), null);
});

test("każdą nutę melodii da się zagrać w zakresie progów jej poziomu", () => {
  for (const m of MELODIE) {
    for (const midi of m.nuty) {
      const miejsce = miejsceNuty(midi, m.poziom, dane);
      assert.ok(miejsce, `${m.id}: ${midi}`);
      assert.ok(miejsce.prog <= POZIOMY[m.poziom].maxProg, `${m.id}: ${midi} na progu ${miejsce.prog}`);
      if (!POZIOMY[m.poziom].znaki) assert.equal(dane.klasy[midi % 12].nazwa_b, null, `${m.id}: bez znaków na poziomie łatwym`);
    }
  }
});

test("miejsce nuty: najniższy próg, a przy remisie wyższa struna (bliżej I pozycji)", () => {
  assert.deepEqual([miejsceNuty(64, "latwy", dane).struna, miejsceNuty(64, "latwy", dane).prog], [1, 0]);
  assert.deepEqual([miejsceNuty(59, "latwy", dane).struna, miejsceNuty(59, "latwy", dane).prog], [2, 0]);
  assert.equal(miejsceNuty(30, "latwy", dane), null);
});
