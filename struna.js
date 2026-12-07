// Brzmienie szarpanej struny nylonowej: Karplus-Strong z ułamkowym opóźnieniem.
// Czysta funkcja: (Hz, częstotliwość próbkowania, sekundy) -> Float32Array. Deterministyczna.
//
// Pętla: opóźnienie całkowite N + filtr uśredniający dwóch próbek (opóźnienie 0,5)
// + filtr wszechprzepustowy pierwszego rzędu (opóźnienie ułamkowe D) + tłumienie g.
// Łączne opóźnienie pętli: N + 0,5 + D = fs / hz, więc wysokość zgadza się w całym zakresie.

const CZAS_ZANIKU = 2.2; // sekundy do spadku o 60 dB
const NARASTANIE = 0.0015; // sekundy
const OPADANIE = 0.06; // sekundy
const SZCZYT = 0.8;

function ziarno32(ziarno) {
  let a = ziarno >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function szarpnietaStruna(hz, fs, sekundy) {
  const dlugosc = Math.max(0, Math.round(fs * sekundy));
  const wyjscie = new Float32Array(dlugosc);
  if (!(hz > 0) || !(fs > 0) || dlugosc === 0) return wyjscie;

  const okres = fs / hz;
  const N = Math.max(2, Math.floor(okres - 1));
  const D = okres - 0.5 - N; // ułamkowe opóźnienie, zwykle od 0,5 do 1,5
  const C = (1 - D) / (1 + D);
  const g = Math.exp((-6.907755 * (1 / hz)) / CZAS_ZANIKU);

  // Wzbudzenie: miękki szum o stałym ziarnie, z grzebieniem imitującym miejsce szarpnięcia.
  const losuj = ziarno32(20240607);
  const szum = new Float64Array(N);
  let poprzedni = 0;
  for (let i = 0; i < N; i++) {
    poprzedni += 0.5 * (losuj() * 2 - 1 - poprzedni);
    szum[i] = poprzedni;
  }
  const przesuniecie = Math.max(1, Math.round(N * 0.18));
  const bufor = new Float64Array(N);
  let srednia = 0;
  for (let i = 0; i < N; i++) {
    bufor[i] = szum[i] - 0.8 * szum[(i - przesuniecie + N) % N];
    srednia += bufor[i];
  }
  srednia /= N;
  for (let i = 0; i < N; i++) bufor[i] -= srednia;

  const surowe = new Float64Array(dlugosc);
  let idx = 0;
  let dPoprz = 0;
  let apWej = 0;
  let apWyj = 0;
  let szczyt = 0;
  for (let n = 0; n < dlugosc; n++) {
    const d = bufor[idx];
    surowe[n] = d;
    const abs = Math.abs(d);
    if (abs > szczyt) szczyt = abs;
    const a = 0.5 * (d + dPoprz);
    dPoprz = d;
    const v = C * a + apWej - C * apWyj;
    apWej = a;
    apWyj = v;
    bufor[idx] = g * v;
    idx = idx + 1 === N ? 0 : idx + 1;
  }

  const skala = szczyt > 0 ? SZCZYT / szczyt : 0;
  const nA = Math.max(1, Math.round(NARASTANIE * fs));
  const nF = Math.max(1, Math.min(Math.round(OPADANIE * fs), Math.floor(dlugosc / 2)));
  const poczatekOpadania = dlugosc - nF;
  const mianownikF = Math.max(1, nF - 1);
  for (let i = 0; i < dlugosc; i++) {
    let w = 1;
    if (i < nA) {
      const s = Math.sin((Math.PI / 2) * (i / nA));
      w = s * s;
    }
    if (i >= poczatekOpadania) {
      const c = Math.cos((Math.PI / 2) * ((i - poczatekOpadania) / mianownikF));
      w *= c * c;
    }
    wyjscie[i] = surowe[i] * skala * w;
  }
  wyjscie[dlugosc - 1] = 0;
  return wyjscie;
}
