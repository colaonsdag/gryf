import { test } from "node:test";
import assert from "node:assert/strict";
import { nadmiar, nastepnaSkala, SKALA_MIN } from "../dopasuj-rdzen.js";

test("nadmiar: większy z dwóch kierunków", () => {
  assert.equal(nadmiar({ wysTresci: 800, wysOkna: 400, szerTresci: 300, szerOkna: 300 }), 2);
  assert.equal(nadmiar({ wysTresci: 100, wysOkna: 400, szerTresci: 450, szerOkna: 300 }), 1.5);
  assert.equal(nadmiar({ wysTresci: 100, wysOkna: 0, szerTresci: 100, szerOkna: 0 }), 1);
});

test("nastepnaSkala: treść mieści się, skala bez zmian", () => {
  assert.equal(nastepnaSkala(1, 1), 1);
  assert.equal(nastepnaSkala(0.8, 0.5), 0.8);
  assert.equal(nastepnaSkala(1, 1.001), 1);
});

test("nastepnaSkala: zmniejsza proporcjonalnie z małym zapasem", () => {
  const s = nastepnaSkala(1, 1.25);
  assert.ok(s < 0.8 && s > 0.79, String(s));
  const t = nastepnaSkala(0.9, 1.5);
  assert.ok(t < 0.6 && t > 0.59, String(t));
});

test("nastepnaSkala: nigdy poniżej minimum ani powyżej obecnej", () => {
  assert.equal(nastepnaSkala(1, 10), SKALA_MIN);
  assert.equal(nastepnaSkala(0.7, 10, 0.6), 0.6);
  assert.ok(nastepnaSkala(0.7, 1.01) <= 0.7);
});
