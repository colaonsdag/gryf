// Krótkie dźwięki interfejsu syntezowane na bieżąco (bez plików): trafienie, błąd, seria, nagroda.

import * as audio from "./audio.js";

let wlaczone = true;
let koniecMs = -Infinity; // performance.now(), do kiedy brzmi ostatni dźwięk interfejsu

// Mikrofon pomija pomiary do tej chwili (z zapasem na pogłos), żeby nie wziąć brzęczyka za grę ucznia.
export const ZAPAS_POGLOSU_MS = 150;
export const dzwiekUIGraDo = () => koniecMs;

export function ustawDzwiekiUI(wartosc) {
  wlaczone = Boolean(wartosc);
}

// nuty: [[hz, start s, długość s, głośność]], barwa: typ oscylatora
function zagraj(nuty, barwa = "triangle") {
  if (!wlaczone) return;
  let c;
  try {
    c = audio.obudz();
  } catch {
    return;
  }
  const t0 = c.currentTime + 0.01;
  const koniecS = Math.max(...nuty.map(([, start, dlugosc]) => start + dlugosc)) + 0.03;
  koniecMs = Math.max(koniecMs, performance.now() + koniecS * 1000 + ZAPAS_POGLOSU_MS);
  for (const [hz, start, dlugosc, glosnosc] of nuty) {
    const osc = c.createOscillator();
    const wzm = c.createGain();
    osc.type = barwa;
    osc.frequency.value = hz;
    const t = t0 + start;
    wzm.gain.setValueAtTime(0.0001, t);
    wzm.gain.exponentialRampToValueAtTime(glosnosc, t + 0.012);
    wzm.gain.exponentialRampToValueAtTime(0.0001, t + dlugosc);
    osc.connect(wzm).connect(c.destination);
    osc.start(t);
    osc.stop(t + dlugosc + 0.02);
  }
}

const RODZAJE = {
  dobrze: () => zagraj([[880, 0, 0.12, 0.12], [1318.5, 0.07, 0.22, 0.1]]),
  zle: () => zagraj([[220, 0, 0.18, 0.1], [207.7, 0.09, 0.22, 0.08]], "sine"),
  seria: () => zagraj([[659.3, 0, 0.1, 0.1], [880, 0.07, 0.1, 0.1], [1174.7, 0.14, 0.25, 0.1]]),
  nagroda: () => zagraj([[523.3, 0, 0.16, 0.1], [659.3, 0.1, 0.16, 0.1], [784, 0.2, 0.16, 0.1], [1046.5, 0.3, 0.5, 0.12]]),
  klik: () => zagraj([[1500, 0, 0.04, 0.04]], "sine"),
  start: () => zagraj([[392, 0, 0.1, 0.08], [587.3, 0.08, 0.2, 0.08]]),
};

export function dzwiekUI(rodzaj) {
  const f = RODZAJE[rodzaj];
  if (f) f();
}
