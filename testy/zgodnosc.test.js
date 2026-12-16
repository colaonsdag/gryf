import { test } from "node:test";
import assert from "node:assert/strict";
import { klonuj, maWlasna, naPozycji, zamienDzieci, probkiZBajtow, uzupelnijBraki } from "../zgodnosc.js";

test("klonuj: głęboka kopia danych postępów, niezależna od oryginału", () => {
  const profil = { imie: "Ola", punkty: 12, umiejetnosci: { "nuta:3:-": { pudla: [1, 2] } }, ustawienia: { motyw: "auto" }, brak: null };
  const kopia = klonuj(profil);
  assert.deepEqual(kopia, profil);
  kopia.umiejetnosci["nuta:3:-"].pudla.push(3);
  kopia.ustawienia.motyw = "scena";
  assert.deepEqual(profil.umiejetnosci["nuta:3:-"].pudla, [1, 2]);
  assert.equal(profil.ustawienia.motyw, "auto");
  assert.equal(klonuj(undefined), undefined);
  assert.equal(klonuj(5), 5);
});

test("maWlasna: tylko własne pola, także dla obiektów bez prototypu", () => {
  assert.equal(maWlasna({ a: 1 }, "a"), true);
  assert.equal(maWlasna({ a: 1 }, "toString"), false);
  const bezProto = Object.create(null);
  bezProto.x = 0;
  assert.equal(maWlasna(bezProto, "x"), true);
});

test("naPozycji: indeksy ujemne liczone od końca", () => {
  assert.equal(naPozycji.call([1, 2, 3], -1), 3);
  assert.equal(naPozycji.call([1, 2, 3], 0), 1);
  assert.equal(naPozycji.call([1, 2, 3], 5), undefined);
  assert.equal(naPozycji.call([1, 2, 3], -4), undefined);
});

test("zamienDzieci: usuwa stare dzieci i dokłada nowe", () => {
  const dodane = [];
  const wezel = {
    dzieci: ["a", "b"],
    get lastChild() {
      return this.dzieci.at(-1) ?? null;
    },
    removeChild(d) {
      this.dzieci.splice(this.dzieci.indexOf(d), 1);
    },
    append(...w) {
      dodane.push(...w);
      this.dzieci.push(...w);
    },
  };
  zamienDzieci.call(wezel, "x", "y");
  assert.deepEqual(wezel.dzieci, ["x", "y"]);
  zamienDzieci.call(wezel);
  assert.deepEqual(wezel.dzieci, []);
});

test("probkiZBajtow: bajty analizatora (128 = cisza) na próbki od -1 do 1", () => {
  const wynik = new Float32Array(4);
  probkiZBajtow(Uint8Array.from([128, 255, 0, 192]), wynik);
  assert.deepEqual(Array.from(wynik), [0, 127 / 128, -1, 0.5]);
});

test("uzupelnijBraki: dokłada tylko brakujące funkcje i niczego nie psuje w nowym środowisku", () => {
  const swiat = { Object: { prototype: Object.prototype }, Array: { prototype: {} }, Blob: { prototype: {} } };
  uzupelnijBraki(swiat);
  assert.equal(typeof swiat.Blob.prototype.text, "function");
  assert.equal(typeof swiat.structuredClone, "function");
  assert.equal(typeof swiat.Object.hasOwn, "function");
  assert.equal(typeof swiat.Array.prototype.at, "function");
  assert.equal(Object.keys(swiat.Array.prototype).includes("at"), false, "at nie może być wyliczalne (psułoby for…in)");

  const wlasne = () => "własne";
  const nowy = { structuredClone: wlasne, Object: { hasOwn: wlasne }, Array: { prototype: { at: wlasne } } };
  uzupelnijBraki(nowy);
  assert.equal(nowy.structuredClone, wlasne);
  assert.equal(nowy.Object.hasOwn, wlasne);
  assert.equal(nowy.Array.prototype.at, wlasne);
});
