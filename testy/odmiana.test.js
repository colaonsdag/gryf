import { test } from "node:test";
import assert from "node:assert/strict";
import { odmiana, punktow } from "../odmiana.js";

test("polska odmiana liczebników", () => {
  const f = ["punkt", "punkty", "punktów"];
  const wynik = [0, 1, 2, 4, 5, 11, 12, 14, 21, 22, 25, 104, 112, 1000].map((n) => odmiana(n, ...f));
  assert.deepEqual(wynik, ["punktów", "punkt", "punkty", "punkty", "punktów", "punktów", "punktów", "punktów", "punktów", "punkty", "punktów", "punkty", "punktów", "punktów"]);
  assert.equal(punktow(2), "2 punkty");
  assert.equal(punktow(1), "1 punkt");
});
