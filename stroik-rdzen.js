// Rachunki stroika bez przeglądarki: częstotliwości, centy, struny, mediana, utrzymanie „Dobrze”.

export const TOLERANCJA_CENTOW = 5;
export const CZAS_UTRZYMANIA_MS = 500;
export const PRZERWA_MS = 400;

export const OKNO_MIN = 2048;
export const OKNO_MAX = 32768;

// Okno analizy: najmniejsza potęga dwójki, która trwa co najmniej minMs (domyślnie 80 ms).
export function rozmiarOkna(fs, minMs = 80) {
  if (typeof fs !== "number" || !(fs > 0) || !Number.isFinite(fs)) return 4096;
  const potrzebne = (fs * minMs) / 1000;
  let okno = OKNO_MIN;
  while (okno < potrzebne && okno < OKNO_MAX) okno *= 2;
  return okno;
}

export function czestotliwoscMidi(midi, a4 = 440) {
  return a4 * 2 ** ((midi - 69) / 12);
}

export function centyMiedzy(hz, wzorHz) {
  return 1200 * Math.log2(hz / wzorHz);
}

// struny: tablica {numer, midi}. Zwraca strunę najbliższą w centach.
export function najblizszaStruna(hz, struny, a4 = 440) {
  let najlepsza = null;
  let odleglosc = Infinity;
  for (const s of struny) {
    const o = Math.abs(centyMiedzy(hz, czestotliwoscMidi(s.midi, a4)));
    if (o < odleglosc) {
      odleglosc = o;
      najlepsza = s;
    }
  }
  return najlepsza;
}

export function mediana(tablica) {
  const t = Array.from(tablica).sort((a, b) => a - b);
  if (t.length === 0) return null;
  const sr = Math.floor(t.length / 2);
  return t.length % 2 === 1 ? t[sr] : (t[sr - 1] + t[sr]) / 2;
}

export function opisWyniku(centy) {
  if (centy < -TOLERANCJA_CENTOW) return "Za nisko, podkręć";
  if (centy > TOLERANCJA_CENTOW) return "Za wysoko, popuść";
  return "blisko";
}

export const STAN_DOBRZE_POCZATKOWY = Object.freeze({ od: null, ostatni: null, dobrze: false });

// „Dobrze” dopiero po 500 ms nieprzerwanie w granicach ±5 centów.
// Brak pomiaru (null) do 400 ms nie przerywa liczenia, dłuższy brak zeruje.
export function stanDobrze(poprzedni, centy, terazMs) {
  const p = poprzedni || STAN_DOBRZE_POCZATKOWY;
  if (centy !== null && centy !== undefined && Math.abs(centy) <= TOLERANCJA_CENTOW) {
    const od = p.od === null || p.od === undefined ? terazMs : p.od;
    return { od, ostatni: terazMs, dobrze: terazMs - od >= CZAS_UTRZYMANIA_MS };
  }
  if ((centy === null || centy === undefined) && p.od !== null && p.od !== undefined && terazMs - p.ostatni <= PRZERWA_MS) {
    return { od: p.od, ostatni: p.ostatni, dobrze: p.dobrze };
  }
  return { od: null, ostatni: null, dobrze: false };
}

export function slowoPolton(n) {
  const liczba = Math.abs(Math.round(n));
  const dwieCyfry = liczba % 100;
  const jednosci = liczba % 10;
  if (liczba === 1) return "półton";
  if (jednosci >= 2 && jednosci <= 4 && !(dwieCyfry >= 12 && dwieCyfry <= 14)) return "półtony";
  return "półtonów";
}
