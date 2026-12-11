// Wspólny mikrofon ćwiczeń i gier: jeden strumień, pomiary {hz, rms, tMs} co 50 ms.
// Ustawienia jak w stroiku: bez AGC i bez tłumienia szumów, bez połączenia z wyjściem (brak sprzężenia).
// Dźwięk nie opuszcza urządzenia.

import * as audio from "./audio.js";
import * as ekran from "./ekran.js";
import { wykryjWysokosc } from "./wysokosc.js";
import { rozmiarOkna } from "./stroik-rdzen.js";
import { zglos } from "./zdarzenia.js";
import { dzwiekUIGraDo } from "./dzwieki-ui.js";

const INTERWAL_MS = 50;

const OPISY_BLEDOW = {
  NotAllowedError: "Nie ma zgody na mikrofon. Pozwól na niego w ustawieniach strony (ikona przy adresie) i spróbuj jeszcze raz.",
  SecurityError: "Nie ma zgody na mikrofon. Pozwól na niego w ustawieniach strony (ikona przy adresie) i spróbuj jeszcze raz.",
  NotFoundError: "Nie znaleziono mikrofonu. Podłącz mikrofon i spróbuj jeszcze raz.",
  OverconstrainedError: "Nie znaleziono mikrofonu. Podłącz mikrofon i spróbuj jeszcze raz.",
  NotReadableError: "Mikrofon używa inny program. Zamknij go i spróbuj jeszcze raz.",
};
export const BRAK_MIKROFONU = "Ta przeglądarka nie pozwala na użycie mikrofonu.";
const NIEZNANY_BLAD = "Nie udało się włączyć mikrofonu. Sprawdź jego podłączenie i spróbuj jeszcze raz.";
export const SCHOWANO = "Aplikacja była schowana, więc mikrofon jest wyłączony.";
export const ODEBRANO = "System odebrał mikrofon.";

let strumien = null;
let ctx = null;
let zrodlo = null;
let analizator = null;
let bufor = null;
let licznik = null;
let oczekujace = null;
const sluchacze = new Set();

export const aktywny = () => strumien !== null;

function oznacz() {
  document.documentElement.dataset.mikrofon = strumien ? "wlaczony" : "wylaczony";
}

function analizuj() {
  if (!analizator) return;
  analizator.getFloatTimeDomainData(bufor);
  let suma = 0;
  for (let i = 0; i < bufor.length; i++) suma += bufor[i] * bufor[i];
  const tMs = performance.now();
  const pomiar = { hz: wykryjWysokosc(bufor, ctx.sampleRate), rms: Math.sqrt(suma / bufor.length), tMs, zagluszony: tMs < dzwiekUIGraDo() };
  for (const fn of sluchacze) {
    try {
      fn(pomiar);
    } catch (e) {
      console.error(e);
    }
  }
}

function sprzatnij() {
  clearInterval(licznik);
  licznik = null;
  if (strumien) for (const s of strumien.getTracks()) s.stop();
  strumien = null;
  if (zrodlo) zrodlo.disconnect();
  zrodlo = null;
  if (analizator) analizator.disconnect();
  analizator = null;
  if (ctx) {
    const stary = ctx;
    ctx = null;
    try {
      stary.close().catch(() => {});
    } catch {
      // już zamknięty
    }
  }
  audio.ustawSesje("playback");
  ekran.zwolnij("mikrofon-cwiczenia");
  oznacz();
}

function utrata(komunikat) {
  if (!strumien) return;
  sprzatnij();
  zglos("mikrofon", { aktywny: false, komunikat });
}

export function wylacz() {
  oczekujace = null;
  if (strumien) {
    sprzatnij();
    zglos("mikrofon", { aktywny: false, komunikat: null });
  }
}

// Zwraca {ok:true} albo {ok:false, komunikat}. Wywołane drugi raz w trakcie prośby o zgodę czeka na tę samą.
export function wlacz() {
  if (strumien) return Promise.resolve({ ok: true });
  if (oczekujace) return oczekujace;
  const proba = (async () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return { ok: false, komunikat: BRAK_MIKROFONU };
    audio.ustawSesje("play-and-record");
    let nowy = null;
    let nowyCtx = null;
    try {
      nowy = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      });
      // Po każdym czekaniu: może ktoś w tym czasie wyłączył ćwiczenie, schował aplikację albo włączył inny strumień.
      const anulowano = () => oczekujace !== proba || document.hidden || strumien !== null;
      const porzuc = () => {
        for (const s of nowy.getTracks()) s.stop();
        if (nowyCtx) nowyCtx.close().catch(() => {});
        if (!strumien) audio.ustawSesje("playback");
        return { ok: false, komunikat: null };
      };
      if (anulowano()) return porzuc();
      nowyCtx = audio.nowyKontekst();
      try {
        await Promise.race([nowyCtx.resume(), new Promise((r) => setTimeout(r, 1000))]);
      } catch {
        // spróbujemy mimo to
      }
      if (anulowano()) return porzuc();
      ctx = nowyCtx;
      zrodlo = ctx.createMediaStreamSource(nowy);
      analizator = ctx.createAnalyser();
      analizator.fftSize = rozmiarOkna(ctx.sampleRate);
      bufor = new Float32Array(analizator.fftSize);
      zrodlo.connect(analizator);
      strumien = nowy;
      for (const s of nowy.getTracks()) s.addEventListener("ended", () => strumien === nowy && utrata(ODEBRANO));
      ekran.trzymaj("mikrofon-cwiczenia");
      licznik = setInterval(analizuj, INTERWAL_MS);
      oznacz();
      zglos("mikrofon", { aktywny: true, komunikat: null });
      return { ok: true };
    } catch (blad) {
      if (nowy) for (const s of nowy.getTracks()) s.stop();
      if (nowyCtx && nowyCtx !== ctx) nowyCtx.close().catch(() => {});
      sprzatnij();
      return { ok: false, komunikat: OPISY_BLEDOW[blad && blad.name] || NIEZNANY_BLAD };
    } finally {
      if (oczekujace === proba) oczekujace = null;
    }
  })();
  oczekujace = proba;
  return proba;
}

// fn({hz, rms, tMs}); zwraca funkcję, która kończy słuchanie.
export function sluchaj(fn) {
  sluchacze.add(fn);
  return () => sluchacze.delete(fn);
}

export const teraz = () => performance.now();

if (typeof document !== "undefined") {
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) utrata(SCHOWANO);
  });
  window.addEventListener("pagehide", () => utrata(SCHOWANO));
}
