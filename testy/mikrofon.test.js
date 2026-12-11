// Wyścigi włączania i wyłączania mikrofonu: po wyłączeniu nie może zostać żaden żywy strumień ani licznik.
import { test, after } from "node:test";
import assert from "node:assert/strict";

const sciezki = [];
const prosbyOZgode = [];
const wznowienia = [];
const konteksty = [];
const interwaly = new Set();
const wszystkieInterwaly = [];

globalThis.document = { hidden: false, documentElement: { dataset: {} }, addEventListener() {} };
globalThis.window = {
  addEventListener() {},
  AudioContext: class {
    constructor() {
      this.sampleRate = 44100;
      this.zamkniety = false;
      konteksty.push(this);
    }
    resume() {
      return new Promise((r) => wznowienia.push(r));
    }
    close() {
      this.zamkniety = true;
      return Promise.resolve();
    }
    createMediaStreamSource() {
      return { connect() {}, disconnect() {} };
    }
    createAnalyser() {
      return { fftSize: 0, disconnect() {}, getFloatTimeDomainData() {} };
    }
  },
};
Object.defineProperty(globalThis, "navigator", {
  value: {
    mediaDevices: {
      getUserMedia: () =>
        new Promise((r) =>
          prosbyOZgode.push(() => {
            const s = { zywa: true, stop() { this.zywa = false; }, addEventListener() {} };
            sciezki.push(s);
            r({ getTracks: () => [s] });
          })
        ),
    },
  },
  configurable: true,
});
const prawdziwySetInterval = globalThis.setInterval;
const prawdziwyClearInterval = globalThis.clearInterval;
globalThis.setInterval = (fn, ms) => {
  const id = prawdziwySetInterval(fn, ms);
  interwaly.add(id);
  wszystkieInterwaly.push(id);
  return id;
};
globalThis.clearInterval = (id) => {
  interwaly.delete(id);
  prawdziwyClearInterval(id);
};

// Wyciekłe liczniki nie mogą zawiesić procesu testów.
after(() => wszystkieInterwaly.forEach((id) => prawdziwyClearInterval(id)));

const chwila = () => new Promise((r) => setTimeout(r, 0));
const mikrofon = await import("../mikrofon.js");
const zywe = () => sciezki.filter((s) => s.zywa).length;

test("wyłączenie w trakcie uruchamiania dźwięku (resume) nie zostawia włączonego mikrofonu", async () => {
  const proba = mikrofon.wlacz();
  await chwila();
  prosbyOZgode.shift()();
  await chwila();
  mikrofon.wylacz(); // uczeń zamyka ćwiczenie, zanim kontekst dźwięku ruszy
  wznowienia.shift()();
  const wynik = await proba;
  assert.equal(wynik.ok, false);
  assert.equal(mikrofon.aktywny(), false);
  assert.equal(zywe(), 0, "żadna ścieżka mikrofonu nie gra");
  assert.equal(interwaly.size, 0, "brak licznika pomiarów");
  assert.ok(konteksty.every((k) => k.zamkniety), "kontekst dźwięku zamknięty");
});

test("podwójne włączenie z wyłączeniem pomiędzy (podwójne stuknięcie) kończy się jednym strumieniem, a wyłączenie zatrzymuje wszystko", async () => {
  const pierwsza = mikrofon.wlacz();
  await chwila();
  mikrofon.wylacz();
  const druga = mikrofon.wlacz();
  await chwila();
  // Obie prośby o zgodę rozstrzygają się po kolei.
  while (prosbyOZgode.length) prosbyOZgode.shift()();
  await chwila();
  while (wznowienia.length) wznowienia.shift()();
  await chwila();
  while (wznowienia.length) wznowienia.shift()();
  const [w1, w2] = await Promise.all([pierwsza, druga]);
  assert.equal(w1.ok, false, "pierwsza, anulowana próba nie włącza mikrofonu");
  assert.equal(w2.ok, true);
  assert.equal(zywe(), 1, "tylko jeden żywy strumień");
  assert.equal(interwaly.size, 1, "tylko jeden licznik pomiarów");
  mikrofon.wylacz();
  assert.equal(zywe(), 0);
  assert.equal(interwaly.size, 0);
});
