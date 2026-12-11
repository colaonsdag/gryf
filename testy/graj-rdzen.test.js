import { test } from "node:test";
import assert from "node:assert/strict";
import { rng, dane } from "./pomoc.js";
import { POZIOMY } from "../trudnosc-rdzen.js";
import { zadaniaGraj, opisZadania, nowyStanZadania, krokZadania, limitGrania, ODCHYLENIE_PODPOWIEDZI } from "../graj-rdzen.js";

const zadanie = (struna, prog) => {
  const m = dane.miejsca.find((x) => x.struna === struna && x.prog === prog);
  return { struna, prog, midi: m.midi, klasa: m.klasa, zapis: "krzyzyk", umiejetnosc: `miejsce:${struna}-${prog}` };
};
const nuta = (midi, centy = 0) => ({ typ: "nuta", midi, centy, tMs: 0 });

test("10 zadań w zasięgu progów poziomu, z kluczem miejsca na gryfie", () => {
  for (const t of ["latwy", "sredni", "trudny"]) {
    const z = zadaniaGraj(t, dane, rng(5));
    assert.equal(z.length, 10);
    for (const x of z) {
      assert.ok(x.prog <= POZIOMY[t].maxProg, `${t}: próg ${x.prog}`);
      assert.equal(x.umiejetnosc, `miejsce:${x.struna}-${x.prog}`);
      assert.equal(dane.miejsca.find((m) => m.struna === x.struna && m.prog === x.prog).midi, x.midi);
    }
  }
});

test("polecenie: na łatwym z nazwą, wyżej tylko nuta; struna zawsze w poleceniu", () => {
  const z = zadanie(1, 0);
  assert.deepEqual(opisZadania(z, "latwy", dane), { tekst: "Zagraj e na strunie 1", nazwa: "e", pokazNazwe: true });
  assert.deepEqual(opisZadania(z, "sredni", dane), { tekst: "Zagraj tę nutę na strunie 1", nazwa: "e", pokazNazwe: false });
  assert.equal(opisZadania(zadanie(2, 2), "trudny", dane).tekst, "Zagraj tę nutę na strunie 2");
});

test("trafienie przy pierwszej próbie liczy się jako dobra odpowiedź", () => {
  const w = krokZadania(nowyStanZadania(), nuta(64), zadanie(1, 0), "sredni", dane);
  assert.equal(w.wynik.dobrze, true);
  assert.deepEqual(w.wynik.zglos, { dobrze: true });
  assert.equal(w.stan.zaliczone, true);
});

test("pomyłka jest zgłaszana raz; późniejsze trafienie zalicza zadanie bez punktów", () => {
  let s = nowyStanZadania();
  let w = krokZadania(s, nuta(62), zadanie(1, 0), "sredni", dane);
  assert.equal(w.wynik.dobrze, false);
  assert.deepEqual(w.wynik.zglos, { dobrze: false });
  assert.match(w.wynik.komunikat, /Słychać d\. Szukamy e\./);
  s = w.stan;
  w = krokZadania(s, nuta(60), zadanie(1, 0), "sredni", dane);
  assert.equal(w.wynik.zglos, null, "druga pomyłka nie jest zgłaszana");
  s = w.stan;
  w = krokZadania(s, nuta(64), zadanie(1, 0), "sredni", dane);
  assert.equal(w.wynik.dobrze, true);
  assert.equal(w.wynik.zglos, null);
  assert.equal(w.stan.zaliczone, true);
  assert.equal(w.stan.proby, 3);
});

test("oktawa: na łatwym każda oktawa się liczy, wyżej podpowiedź kierunku", () => {
  assert.equal(krokZadania(nowyStanZadania(), nuta(52), zadanie(1, 0), "latwy", dane).wynik.dobrze, true);
  const nizej = krokZadania(nowyStanZadania(), nuta(52), zadanie(1, 0), "sredni", dane).wynik;
  assert.equal(nizej.dobrze, false);
  assert.match(nizej.komunikat, /oktawę niżej/);
  assert.match(krokZadania(nowyStanZadania(), nuta(76), zadanie(1, 0), "trudny", dane).wynik.komunikat, /oktawę wyżej/);
});

test("po zaliczeniu kolejne dźwięki nic nie zmieniają", () => {
  const s = krokZadania(nowyStanZadania(), nuta(64), zadanie(1, 0), "sredni", dane).stan;
  const w = krokZadania(s, nuta(62), zadanie(1, 0), "sredni", dane);
  assert.equal(w.wynik, null);
  assert.equal(w.stan, s);
});

test("rozstrojenie trafienia jest przekazane dalej do podpowiedzi strojenia", () => {
  assert.ok(ODCHYLENIE_PODPOWIEDZI === 30);
  const w = krokZadania(nowyStanZadania(), nuta(64, 38), zadanie(1, 0), "sredni", dane);
  assert.equal(w.wynik.centy, 38);
});

test("czas na zadanie: półtora raza dłużej niż w quizie", () => {
  assert.equal(limitGrania("latwy"), 30);
  assert.equal(limitGrania("sredni"), 15);
  assert.equal(limitGrania("trudny"), 8);
});

test("Echo: 10 dźwięków ze słuchu w zakresie poziomu, klucz umiejętności słuchu", async () => {
  const { zadaniaEcho } = await import("../graj-rdzen.js");
  const { klasySluchu } = await import("../trudnosc-rdzen.js");
  for (const t of ["latwy", "sredni", "trudny"]) {
    const z = zadaniaEcho(t, dane, rng(9));
    assert.equal(z.length, 10);
    for (let i = 0; i < z.length; i++) {
      assert.ok(klasySluchu(t).includes(z[i].klasa), `${t}: klasa ${z[i].klasa}`);
      assert.ok(z[i].prog <= POZIOMY[t].maxProg);
      assert.equal(z[i].umiejetnosc, `sluch:${z[i].klasa}`);
      assert.equal(z[i].rodzaj, "echo");
      if (i > 0) assert.notEqual(z[i].midi, z[i - 1].midi, "nie ten sam dźwięk dwa razy pod rząd");
    }
  }
});

test("Echo: polecenie bez nazwy i bez struny", () => {
  const z = { rodzaj: "echo", struna: 3, prog: 0, midi: 55, klasa: 7, zapis: "krzyzyk", umiejetnosc: "sluch:7" };
  assert.deepEqual(opisZadania(z, "latwy", dane), { tekst: "Zagraj dźwięk, który słyszysz", nazwa: "g", pokazNazwe: false });
});
