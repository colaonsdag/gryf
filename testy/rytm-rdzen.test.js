import { test } from "node:test";
import assert from "node:assert/strict";
import { TEMPO, TOLERANCJA_MS, planRytmu, ocenUderzenie, nowyStanRytmu, zapiszUderzenie, podsumujRytm, ocenaUderzenia } from "../rytm-rdzen.js";

test("tempo i tolerancja rosną z poziomem trudności", () => {
  assert.deepEqual(TEMPO, { latwy: 60, sredni: 72, trudny: 90 });
  assert.deepEqual(TOLERANCJA_MS, { latwy: 180, sredni: 120, trudny: 80 });
});

test("plan: takt wstępu, potem cele na „raz” albo na każdą ćwierćnutę", () => {
  const raz = planRytmu({ startMs: 1000, tempo: 60, takty: 2 });
  assert.equal(raz.okresMs, 1000);
  assert.deepEqual(raz.uderzenia.slice(0, 5), [1000, 2000, 3000, 4000, 5000]);
  assert.deepEqual(raz.wstep, [1000, 2000, 3000, 4000]);
  assert.deepEqual(raz.cele, [5000, 9000]);
  assert.equal(raz.koniecMs, 13000);
  const kazda = planRytmu({ startMs: 0, tempo: 120, takty: 1, naKazda: true });
  assert.deepEqual(kazda.cele, [2000, 2500, 3000, 3500]);
});

test("ocena uderzenia: najbliższy cel, odchylenie ze znakiem, trafienie w tolerancji", () => {
  assert.deepEqual(ocenUderzenie(5100, [5000, 9000], 120), { indeks: 0, odchylenieMs: 100, trafienie: true });
  assert.deepEqual(ocenUderzenie(8850, [5000, 9000], 120), { indeks: 1, odchylenieMs: -150, trafienie: false });
  assert.deepEqual(ocenUderzenie(9080, [5000, 9000], 80), { indeks: 1, odchylenieMs: 80, trafienie: true });
});

test("uderzenia: każdy cel liczy się raz; uderzenie daleko od celu jest pomijane", () => {
  const cele = [5000, 9000];
  let s = nowyStanRytmu(cele.length);
  let w = zapiszUderzenie(s, { tMs: 5050, dobraNuta: true }, cele, 120, 1000);
  assert.deepEqual(w.wynik, { indeks: 0, odchylenieMs: 50, trafienie: true, dobraNuta: true });
  s = w.stan;
  w = zapiszUderzenie(s, { tMs: 5200, dobraNuta: true }, cele, 120, 1000);
  assert.equal(w.wynik, null, "drugie uderzenie w ten sam cel");
  w = zapiszUderzenie(w.stan, { tMs: 7000, dobraNuta: true }, cele, 120, 1000);
  assert.equal(w.wynik, null, "w połowie między celami (dalej niż pół miary)");
  w = zapiszUderzenie(w.stan, { tMs: 8900, dobraNuta: false }, cele, 120, 1000);
  assert.deepEqual(w.wynik, { indeks: 1, odchylenieMs: -100, trafienie: true, dobraNuta: false });
  assert.deepEqual(podsumujRytm(w.stan), { trafione: 1, razem: 2, procent: 50, srednieOdchylenieMs: -25, tendencja: null });
});

test("podsumowanie: tendencja do spieszenia albo spóźniania, cele bez uderzenia to pudła", () => {
  const cele = [1000, 2000, 3000, 4000];
  let s = nowyStanRytmu(4);
  for (const t of [1060, 2070, 3050]) s = zapiszUderzenie(s, { tMs: t, dobraNuta: true }, cele, 120, 1000).stan;
  const p = podsumujRytm(s);
  assert.equal(p.trafione, 3);
  assert.equal(p.procent, 75);
  assert.equal(p.srednieOdchylenieMs, 60);
  assert.equal(p.tendencja, "spoznienie");
  let w = nowyStanRytmu(2);
  w = zapiszUderzenie(w, { tMs: 950, dobraNuta: true }, [1000, 2000], 120, 1000).stan;
  w = zapiszUderzenie(w, { tMs: 1940, dobraNuta: true }, [1000, 2000], 120, 1000).stan;
  assert.equal(podsumujRytm(w).tendencja, "pospiech");
  assert.deepEqual(podsumujRytm(nowyStanRytmu(3)), { trafione: 0, razem: 3, procent: 0, srednieOdchylenieMs: 0, tendencja: null });
});

test("ocena słowna uderzenia", () => {
  assert.equal(ocenaUderzenia({ odchylenieMs: 10, trafienie: true }, 120), "Idealnie!");
  assert.equal(ocenaUderzenia({ odchylenieMs: -90, trafienie: true }, 120), "Trochę za wcześnie");
  assert.equal(ocenaUderzenia({ odchylenieMs: 90, trafienie: true }, 120), "Trochę za późno");
  assert.equal(ocenaUderzenia({ odchylenieMs: -300, trafienie: false }, 120), "Za wcześnie");
  assert.equal(ocenaUderzenia({ odchylenieMs: 300, trafienie: false }, 120), "Za późno");
});
