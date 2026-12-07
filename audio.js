// Wspólny kontekst dźwięku: szarpana struna (stroik, quizy, gryf) i kliknięcia metronomu.

import { szarpnietaStruna } from "./struna.js";
import { czestotliwoscMidi } from "./stroik-rdzen.js";
import { klikniecie, LIMIT_CISZY_MS } from "./metronom-rdzen.js";

export const DLUGOSC_DZWIEKU = 2;
const LIMIT_WZNOWIENIA_MS = 1000;

let kontekstAudio = null;
let sesjaUstawiona = false;
let pamiec = new Map();
const aktywne = new Set();

// Gdzie istnieje audioSession (Safari na iPhonie), „playback” daje dźwięk mimo wyciszonego dzwonka.
export function ustawSesje(typ) {
  try {
    if (navigator.audioSession) navigator.audioSession.type = typ;
  } catch {
    // starsza przeglądarka: nic do zrobienia
  }
}

export function nowyKontekst(opcje) {
  const Klasa = window.AudioContext || window.webkitAudioContext;
  return new Klasa(opcje);
}

export function kontekst() {
  if (!kontekstAudio || kontekstAudio.state === "closed") {
    kontekstAudio = nowyKontekst({ latencyHint: "interactive" });
    pamiec = new Map();
    if (!sesjaUstawiona) ustawSesje("playback");
    sesjaUstawiona = true;
  }
  return kontekstAudio;
}

// Porzuca kontekst, który nie chce ruszyć. Następne dotknięcie utworzy nowy.
export function odNowa(stary = kontekstAudio) {
  if (!stary || stary !== kontekstAudio) return;
  kontekstAudio = null;
  pamiec = new Map();
  aktywne.clear();
  stary.onstatechange = null;
  try {
    stary.close().catch(() => {});
  } catch {
    // już zamknięty
  }
}

// Do wołania prosto z dotknięcia: prosi o dźwięk i nie czeka na odpowiedź, bo na iPhonie może nie przyjść.
export function obudz() {
  const c = kontekst();
  if (c.state !== "running") c.resume().catch(() => {});
  return c;
}

// Wznawia kontekst w każdym stanie innym niż „running” (też „interrupted” po rozmowie).
// W stanie „interrupted” obietnica może wisieć, więc czekamy najwyżej sekundę.
export async function wznow() {
  const c = kontekst();
  if (c.state !== "running") {
    try {
      await Promise.race([c.resume(), new Promise((koniec) => setTimeout(koniec, LIMIT_WZNOWIENIA_MS))]);
    } catch {
      // przeglądarka nie pozwoliła; spróbujemy przy następnym geście
    }
  }
  return c;
}

// Wznawianie przy dotknięciu i po powrocie do aplikacji. Wołane raz z app.js.
export function zainstalujWznawianie() {
  const wznowJesliTrzeba = () => {
    if (kontekstAudio && kontekstAudio.state !== "running") wznow();
  };
  document.addEventListener("touchend", wznowJesliTrzeba, { capture: true, passive: true });
  document.addEventListener("click", wznowJesliTrzeba, { capture: true, passive: true });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) wznowJesliTrzeba();
  });
  window.addEventListener("pageshow", wznowJesliTrzeba);
}

export function teraz() {
  return kontekst().currentTime;
}

function bufor(c, midi, a4) {
  const klucz = `${midi}|${a4}|${c.sampleRate}`;
  let b = pamiec.get(klucz);
  if (!b) {
    const probki = szarpnietaStruna(czestotliwoscMidi(midi, a4), c.sampleRate, DLUGOSC_DZWIEKU);
    b = c.createBuffer(1, probki.length, c.sampleRate);
    b.copyToChannel(probki, 0);
    pamiec.set(klucz, b);
  }
  return b;
}

// kiedy: czas w sekundach zegara kontekstu (0 = od razu). Zwraca czas trwania dźwięku.
export function zagrajDzwiek(midi, a4 = 440, kiedy = 0) {
  const c = obudz();
  const zegar = c.currentTime;
  setTimeout(() => {
    if (!document.hidden && c.currentTime === zegar) odNowa(c); // zegar stoi, choć dźwięk miał zagrać
  }, LIMIT_CISZY_MS);
  const zrodlo = c.createBufferSource();
  zrodlo.buffer = bufor(c, midi, a4);
  zrodlo.connect(c.destination);
  zrodlo.start(Math.max(kiedy, c.currentTime));
  aktywne.add(zrodlo);
  zrodlo.onended = () => aktywne.delete(zrodlo);
  return DLUGOSC_DZWIEKU;
}

export function ucisz() {
  for (const z of aktywne) {
    try {
      z.stop();
    } catch {
      // już zatrzymane
    }
  }
  aktywne.clear();
}

const KLIKNIECIA = {
  akcent: { hz: 1600, glosnosc: 1 },
  mocne: { hz: 1100, glosnosc: 0.8 },
  ciche: { hz: 850, glosnosc: 0.35 },
};

function buforKlikniecia(c, rodzaj) {
  const klucz = `klik|${rodzaj}|${c.sampleRate}`;
  let b = pamiec.get(klucz);
  if (!b) {
    const { hz, glosnosc } = KLIKNIECIA[rodzaj];
    const probki = klikniecie(hz, glosnosc, c.sampleRate);
    b = c.createBuffer(1, probki.length, c.sampleRate);
    b.copyToChannel(probki, 0);
    pamiec.set(klucz, b);
  }
  return b;
}

// Dźwięk metronomu w podanym czasie zegara kontekstu. Zwraca źródło, żeby dało się je zatrzymać.
export function kliknij(kiedy, rodzaj) {
  const c = kontekst();
  const zrodlo = c.createBufferSource();
  zrodlo.buffer = buforKlikniecia(c, KLIKNIECIA[rodzaj] ? rodzaj : "mocne");
  zrodlo.connect(c.destination);
  zrodlo.start(Math.max(kiedy, c.currentTime));
  return zrodlo;
}
