import { test } from "node:test";
import assert from "node:assert/strict";
import { idZAdresu } from "../widok.js";

test("adres z parametrami i dawne adresy", () => {
  assert.deepEqual(idZAdresu("#cwicz/quiz/nazwa/latwy"), { id: "cwicz", parametry: ["quiz", "nazwa", "latwy"] });
  assert.deepEqual(idZAdresu("#quizy"), { id: "cwicz", parametry: [] });
  assert.deepEqual(idZAdresu("#gryf"), { id: "poznaj", parametry: [] });
  assert.deepEqual(idZAdresu("#postepy/%C5%BC"), { id: "postepy", parametry: ["ż"] });
});

test("zepsute kodowanie w adresie nie wywraca aplikacji", () => {
  assert.deepEqual(idZAdresu("#cwicz/%"), { id: "cwicz", parametry: ["%"] });
  assert.deepEqual(idZAdresu("#cwicz/%E0%A4%A"), { id: "cwicz", parametry: ["%E0%A4%A"] });
});
