// Rachunki metronomu bez przeglądarki: tempo, nazwy włoskie, stuknięcia, układanie uderzeń.

export const MIN_TEMPO = 30;
export const MAX_TEMPO = 240;
export const USTAWIENIA_DOMYSLNE = Object.freeze({ tempo: 90, uderzenia: 4, podzial: 1, akcent: true });

export function ograniczTempo(x) {
  const liczba = Number(x);
  if (!Number.isFinite(liczba)) return 120;
  return Math.min(MAX_TEMPO, Math.max(MIN_TEMPO, Math.round(liczba)));
}

const NAZWY_TEMPA = [
  [39, "Grave"],
  [59, "Largo"],
  [65, "Larghetto"],
  [75, "Adagio"],
  [107, "Andante"],
  [119, "Moderato"],
  [155, "Allegro"],
  [175, "Vivace"],
  [199, "Presto"],
  [Infinity, "Prestissimo"],
];

export function nazwaTempa(bpm) {
  const t = ograniczTempo(bpm);
  for (const [gora, nazwa] of NAZWY_TEMPA) if (t <= gora) return nazwa;
  return "Prestissimo";
}

// Czasy stuknięć w milisekundach. Liczy się tylko seria po ostatniej przerwie dłuższej niż 2 s.
export function tempoZeStukniec(czasyMs) {
  const t = Array.from(czasyMs || []);
  let start = 0;
  for (let i = 1; i < t.length; i++) if (t[i] - t[i - 1] > 2000) start = i;
  const seria = t.slice(start).slice(-8);
  if (seria.length < 2) return null;
  const odstep = (seria[seria.length - 1] - seria[0]) / (seria.length - 1);
  if (!(odstep > 0)) return null;
  return ograniczTempo(60000 / odstep);
}

// stan = {czas, uderzenie, czesc}; ustawienia = {tempo, uderzenia, podzial, akcent}.
// Nie zmienia argumentów. Zwraca {stan, zdarzenia}.
export function ulozUderzenia(stan, ustawienia, doCzasu) {
  const tempo = ograniczTempo(ustawienia.tempo);
  const uderzenia = Math.max(1, Math.round(ustawienia.uderzenia) || 1);
  const podzial = Math.max(1, Math.round(ustawienia.podzial) || 1);
  let { czas, uderzenie, czesc } = stan;
  if (uderzenie >= uderzenia) uderzenie = 0;
  if (czesc >= podzial) czesc = 0;
  const zdarzenia = [];
  while (czas < doCzasu) {
    let rodzaj = "ciche";
    if (czesc === 0) rodzaj = uderzenie === 0 && ustawienia.akcent ? "akcent" : "mocne";
    zdarzenia.push({ czas, uderzenie, czesc, rodzaj });
    czas += 60 / tempo / podzial;
    czesc += 1;
    if (czesc >= podzial) {
      czesc = 0;
      uderzenie = (uderzenie + 1) % uderzenia;
    }
  }
  return { stan: { czas, uderzenie, czesc }, zdarzenia };
}

export const ZALEGLOSC = 0.1; // sekundy spóźnienia, od których uderzenia się nie nadrabia
export const PRZESUNIECIE = 0.05; // sekundy: o tyle po „teraz” wznawiamy równą grę

export const LIMIT_CISZY_MS = 3000; // tak długo czekamy, aż telefon włączy dźwięk

// Co zrobić z metronomem w każdej chwili: także zaraz po starcie i po odblokowaniu telefonu.
// ciszaMs: od ilu milisekund zegar dźwięku stoi. iPhone włącza dźwięk z opóźnieniem, a czasem mówi „running”,
// choć zegar stoi, więc liczy się zegar, a nie sama nazwa stanu.
// Zwraca {akcja: "nic" | "czekaj" | "graj" | "stop", czas, pominieto}.
// „graj” z pominieto = true: zaległy czas pomijamy, kolejkę uderzeń czyścimy, gramy od czasu `czas`.
export function decyzjaPoPrzerwie({ gra, stanKontekstu, czasNastepnego, teraz, ciszaMs = 0 }) {
  if (!gra) return { akcja: "nic", czas: czasNastepnego, pominieto: false };
  if (stanKontekstu === "closed" || ciszaMs >= LIMIT_CISZY_MS) return { akcja: "stop", czas: czasNastepnego, pominieto: false };
  if (stanKontekstu !== "running") return { akcja: "czekaj", czas: czasNastepnego, pominieto: false };
  if (czasNastepnego < teraz - ZALEGLOSC) return { akcja: "graj", czas: teraz + PRZESUNIECIE, pominieto: true };
  return { akcja: "graj", czas: czasNastepnego, pominieto: false };
}

// Próbki jednego kliknięcia: drewniany stuk, który przebija się przez gitarę także z głośnika telefonu.
export function klikniecie(hz, glosnosc, czestotliwoscProbkowania) {
  const fs = czestotliwoscProbkowania;
  const probki = new Float32Array(Math.round(0.11 * fs));
  let szczyt = 0;
  for (let i = 0; i < probki.length; i++) {
    const t = i / fs;
    const x =
      Math.min(1, t / 0.001) *
      (Math.sin(2 * Math.PI * hz * t) * Math.exp(-t / 0.018) + 0.5 * Math.sin(2 * Math.PI * hz * 2.4 * t) * Math.exp(-t / 0.008));
    probki[i] = x;
    szczyt = Math.max(szczyt, Math.abs(x));
  }
  for (let i = 0; i < probki.length; i++) probki[i] *= glosnosc / szczyt;
  return probki;
}

function calkowita(wartosc, min, max, domyslna) {
  return Number.isInteger(wartosc) && wartosc >= min && wartosc <= max ? wartosc : domyslna;
}

// Oczyszcza dane odczytane z pamięci przeglądarki; złe pola dostają wartości domyślne.
export function sprawdzUstawienia(obj) {
  const o = obj && typeof obj === "object" ? obj : {};
  const d = USTAWIENIA_DOMYSLNE;
  return {
    tempo: Number.isFinite(o.tempo) && o.tempo >= MIN_TEMPO && o.tempo <= MAX_TEMPO ? Math.round(o.tempo) : d.tempo,
    uderzenia: calkowita(o.uderzenia, 1, 7, d.uderzenia),
    podzial: calkowita(o.podzial, 1, 4, d.podzial),
    akcent: typeof o.akcent === "boolean" ? o.akcent : d.akcent,
  };
}
