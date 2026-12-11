// Syntetyczne sygnały gitary do testów egzaminatora (bez nagrań).
// Szarpnięcie = Karplus–Strong z struna.js, z opcjonalnym rozstrojeniem, szumem i silną drugą harmoniczną.
import { szarpnietaStruna } from "../struna.js";
import { wykryjWysokosc } from "../wysokosc.js";
import { rozmiarOkna, czestotliwoscMidi } from "../stroik-rdzen.js";
import { rng } from "./pomoc.js";

export const FS = 44100;

export function szarpniecie(midi, { fs = FS, a4 = 440, centy = 0, szum = 0, harmoniczna2 = 0, sekundy = 0.8, glosnosc = 1, ziarno = 7 } = {}) {
  const hz = czestotliwoscMidi(midi, a4) * 2 ** (centy / 1200);
  const s = szarpnietaStruna(hz, fs, sekundy);
  if (harmoniczna2 > 0) {
    const h = szarpnietaStruna(hz * 2, fs, sekundy);
    for (let i = 0; i < s.length; i++) s[i] = (s[i] + harmoniczna2 * h[i]) / (1 + harmoniczna2);
  }
  const los = rng(ziarno);
  for (let i = 0; i < s.length; i++) s[i] = s[i] * glosnosc + szum * (los() * 2 - 1);
  return s;
}

export function cisza(sekundy, { fs = FS, szum = 0, ziarno = 3 } = {}) {
  const s = new Float32Array(Math.round(fs * sekundy));
  const los = rng(ziarno);
  if (szum > 0) for (let i = 0; i < s.length; i++) s[i] = szum * (los() * 2 - 1);
  return s;
}

export function sklej(...czesci) {
  const wynik = new Float32Array(czesci.reduce((a, c) => a + c.length, 0));
  let o = 0;
  for (const c of czesci) {
    wynik.set(c, o);
    o += c.length;
  }
  return wynik;
}

// Tak jak w przeglądarce: co krokMs bierzemy ostatnie okno próbek, liczymy Hz i RMS.
export function pomiaryZSygnalu(probki, fs = FS, { krokMs = 50 } = {}) {
  const okno = rozmiarOkna(fs);
  const krok = Math.round((fs * krokMs) / 1000);
  const wynik = [];
  for (let koniec = krok; koniec <= probki.length; koniec += krok) {
    const fragment = probki.subarray(Math.max(0, koniec - okno), koniec);
    let suma = 0;
    for (let i = 0; i < fragment.length; i++) suma += fragment[i] * fragment[i];
    const rms = Math.sqrt(suma / Math.max(1, fragment.length));
    const hz = fragment.length === okno ? wykryjWysokosc(fragment, fs) : null;
    wynik.push({ hz, rms, tMs: Math.round((koniec / fs) * 1000) });
  }
  return wynik;
}
