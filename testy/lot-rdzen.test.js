import { test } from "node:test";
import assert from "node:assert/strict";
import { USTAWIENIA_LOTU, ZYCIA, nowyLot, krokLotu, odpowiedzLotu, pierwsza } from "../lot-rdzen.js";

let licznik = 0;
const nowa = () => ({ klasa: licznik++ % 7 });
const zgodna = (p, klasa) => p.klasa === klasa;

test("ustawienia: im trudniej, tym szybciej i gęściej", () => {
  assert.ok(USTAWIENIA_LOTU.latwy.czasLotuMs > USTAWIENIA_LOTU.sredni.czasLotuMs);
  assert.ok(USTAWIENIA_LOTU.sredni.czasLotuMs > USTAWIENIA_LOTU.trudny.czasLotuMs);
  assert.ok(USTAWIENIA_LOTU.latwy.odstepMs > USTAWIENIA_LOTU.trudny.odstepMs);
  assert.equal(ZYCIA, 3);
});

test("pierwsza nuta pojawia się od razu, następne co odstęp; nuta leci od 0 do 1", () => {
  const u = USTAWIENIA_LOTU.latwy;
  let { stan, zdarzenia } = krokLotu(nowyLot("latwy"), 0, nowa);
  assert.deepEqual(zdarzenia.map((z) => z.typ), ["nowa"]);
  assert.equal(stan.nuty.length, 1);
  ({ stan } = krokLotu(stan, u.czasLotuMs / 2, nowa));
  assert.ok(Math.abs(stan.nuty[0].postep - 0.5) < 1e-9);
  ({ stan, zdarzenia } = krokLotu(stan, u.odstepMs - u.czasLotuMs / 2, nowa));
  assert.equal(stan.nuty.length, 2);
});

test("nuta, która doleci do klucza, zabiera życie; bez żyć gra się kończy", () => {
  const u = USTAWIENIA_LOTU.trudny;
  let { stan } = krokLotu(nowyLot("trudny"), 0, nowa);
  let zd = [];
  for (let i = 0; i < 200 && !stan.koniec; i++) {
    const w = krokLotu(stan, 100, nowa);
    stan = w.stan;
    zd.push(...w.zdarzenia);
  }
  assert.equal(stan.koniec, true);
  assert.equal(stan.zycia, 0);
  assert.equal(zd.filter((z) => z.typ === "ucieczka").length, ZYCIA);
  assert.equal(zd.at(-1).typ, "koniec");
  assert.ok(u.czasLotuMs > 0);
  // Po końcu nic się nie dzieje.
  const po = krokLotu(stan, 5000, nowa);
  assert.deepEqual(po.zdarzenia, []);
});

test("odpowiedź dotyczy nuty najbliżej klucza; dobra ją zbija, zła popycha do przodu", () => {
  let { stan } = krokLotu(nowyLot("latwy"), 0, () => ({ klasa: 0 }));
  ({ stan } = krokLotu(stan, USTAWIENIA_LOTU.latwy.odstepMs, () => ({ klasa: 4 })));
  assert.equal(pierwsza(stan).p.klasa, 0);
  let w = odpowiedzLotu(stan, 4, zgodna);
  assert.equal(w.zdarzenie.typ, "pudlo");
  assert.ok(pierwsza(w.stan).postep > pierwsza(stan).postep);
  assert.equal(w.stan.seria, 0);
  w = odpowiedzLotu(w.stan, 0, zgodna);
  assert.equal(w.zdarzenie.typ, "trafienie");
  assert.equal(w.stan.wynik, 1);
  assert.equal(pierwsza(w.stan).p.klasa, 4);
  assert.equal(odpowiedzLotu(nowyLot("latwy"), 0, zgodna).zdarzenie, null, "bez nut nie ma czego zbić");
});

test("co 5 trafień tempo rośnie, ale najwyżej dwukrotnie", () => {
  let { stan } = krokLotu(nowyLot("sredni"), 0, () => ({ klasa: 2 }));
  for (let i = 0; i < 60; i++) {
    if (!pierwsza(stan)) stan = krokLotu(stan, USTAWIENIA_LOTU.sredni.odstepMs, () => ({ klasa: 2 })).stan;
    stan = odpowiedzLotu(stan, 2, zgodna).stan;
    if (stan.wynik === 5) assert.ok(stan.tempo > 1);
  }
  assert.ok(stan.tempo <= 2);
  assert.equal(stan.najdluzszaSeria, stan.wynik);
});
