// Wykrywanie wysokości dźwięku metodą McLeoda (znormalizowana funkcja różnicy kwadratów, NSDF).
// Czysta funkcja: (próbki, częstotliwość próbkowania) -> Hz albo null. Bez stanu, bez losowości.

export const MIN_HZ = 70;
export const MAX_HZ = 700;

const PROG_CISZY = 0.005; // najmniejsze skuteczne natężenie (RMS)
const PROG_WYRAZNOSCI = 0.8; // najmniejsza wartość szczytu NSDF
const WSPOLCZYNNIK_K = 0.95; // pierwszy szczyt nie niższy niż K * najwyższy szczyt
const MAX_PROBEK = 32768;

export function wykryjWysokosc(probki, fs) {
  if (!probki || !(fs > 0)) return null;
  const maxLag = Math.ceil(fs / MIN_HZ) + 2;
  const minLag = Math.max(2, Math.floor(fs / MAX_HZ) - 2);
  const n = Math.min(probki.length, MAX_PROBEK);
  if (n < 2 * Math.ceil(fs / MIN_HZ)) return null;

  // Kopia bez składowej stałej.
  const x = new Float64Array(n);
  let suma = 0;
  for (let i = 0; i < n; i++) {
    x[i] = probki[i];
    suma += x[i];
  }
  const srednia = suma / n;
  // Sumy częściowe kwadratów: sk[i] = suma kwadratów próbek 0..i-1.
  const sk = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) {
    x[i] -= srednia;
    sk[i + 1] = sk[i] + x[i] * x[i];
  }
  const rms = Math.sqrt(sk[n] / n);
  if (!(rms >= PROG_CISZY)) return null;

  const nsdf = new Float64Array(maxLag + 2);
  for (let t = 0; t <= maxLag + 1; t++) {
    const dl = n - t;
    let r = 0;
    for (let i = 0; i < dl; i++) r += x[i] * x[i + t];
    const m = sk[dl] + (sk[n] - sk[t]);
    nsdf[t] = m > 0 ? (2 * r) / m : 0;
  }

  // Szczyty: największa wartość w każdym dodatnim płacie funkcji.
  const szczyty = [];
  let t = 1;
  while (t <= maxLag && nsdf[t] > 0) t++; // pomiń pierwszy płat wokół zera
  while (t <= maxLag) {
    while (t <= maxLag && nsdf[t] <= 0) t++;
    let najlepszy = -1;
    let wartosc = -Infinity;
    while (t <= maxLag && nsdf[t] > 0) {
      if (nsdf[t] > wartosc) {
        wartosc = nsdf[t];
        najlepszy = t;
      }
      t++;
    }
    if (
      najlepszy >= minLag &&
      nsdf[najlepszy] >= nsdf[najlepszy - 1] &&
      nsdf[najlepszy] >= nsdf[najlepszy + 1]
    ) {
      szczyty.push(najlepszy);
    }
  }
  if (szczyty.length === 0) return null;

  let najwyzszy = 0;
  for (const s of szczyty) if (nsdf[s] > najwyzszy) najwyzszy = nsdf[s];
  const prog = WSPOLCZYNNIK_K * najwyzszy;
  const wybrany = szczyty.find((s) => nsdf[s] >= prog);
  if (wybrany === undefined || nsdf[wybrany] < PROG_WYRAZNOSCI) return null;

  // Interpolacja paraboliczna wokół szczytu.
  const a = nsdf[wybrany - 1];
  const b = nsdf[wybrany];
  const c = nsdf[wybrany + 1];
  const mian = a - 2 * b + c;
  let delta = mian < 0 ? (0.5 * (a - c)) / mian : 0;
  if (delta > 1) delta = 1;
  if (delta < -1) delta = -1;
  const lag = wybrany + delta;
  const hz = fs / lag;
  return hz >= MIN_HZ * 0.9 && hz <= MAX_HZ * 1.1 ? hz : null;
}
