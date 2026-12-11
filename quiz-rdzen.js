// Rachunki quizów bez przeglądarki: losowanie rundy, sprawdzanie, wynik, powtórki.
// Losowość tylko przez parametr rng (funkcja zwracająca liczbę z przedziału [0, 1)).

import { POZIOMY, miejscaPoziomu, klasySluchu, sprawdzTrudnosc } from "./trudnosc-rdzen.js";

export const RODZAJE = ["dzwiek", "nutka", "nazwa", "progi"];
export const DLUGOSC_RUNDY = 10;

function miejsceZDanych(dane, struna, prog) {
  return dane.miejsca.find((m) => m.struna === struna && m.prog === prog);
}

function klasaZDanych(dane, klasa) {
  return dane.klasy.find((k) => k.klasa === klasa);
}

function pula(rodzaj, trudnosc, dane) {
  if (rodzaj === "dzwiek") {
    const klasy = klasySluchu(trudnosc);
    return dane.dzwiek.pytania
      .filter((q) => klasy.includes(q.klasa))
      .map((q) => ({ struna: q.struna, prog: q.prog, midi: q.midi, klasa: q.klasa }));
  }
  return miejscaPoziomu(trudnosc, dane).map((m) => ({ struna: m.struna, prog: m.prog, midi: m.midi, klasa: m.klasa }));
}

// Losuje indeks proporcjonalnie do wag (wagi > 0).
function wybierzWazony(wagi, rng) {
  const suma = wagi.reduce((a, b) => a + b, 0);
  let r = rng() * suma;
  for (let i = 0; i < wagi.length; i++) {
    r -= wagi[i];
    if (r < 0) return i;
  }
  return wagi.length - 1;
}

function bezpiecznaWaga(waga, klucz) {
  const w = Number(waga(klucz));
  return Number.isFinite(w) && w > 0 ? w : 0.001;
}

// waga(kluczUmiejetnosci) -> liczba > 0; słabsze i zaległe umiejętności dostają większą wagę.
export function losujRunde(rodzaj, trudnosc, dane, rng, waga = () => 1) {
  const t = sprawdzTrudnosc(trudnosc);
  const zZapisem = pula(rodzaj, t, dane).flatMap((q) => {
    const k = klasaZDanych(dane, q.klasa);
    const oba = (rodzaj === "nutka" || rodzaj === "progi") && k.nazwa_b !== null;
    const baza = { rodzaj, trudnosc: t, ...q };
    return oba ? [{ ...baza, zapis: "krzyzyk" }, { ...baza, zapis: "bemol" }] : [{ ...baza, zapis: "krzyzyk" }];
  });
  // Tożsamość pytania: to, co uczeń widzi lub słyszy. Ta sama nuta z dwóch strun to jedno pytanie w quizie „nutka”.
  const kandydaci = [];
  const znane = new Set();
  for (const p of zZapisem) {
    const klucz = kluczUmiejetnosci(p, dane);
    const id = `${klucz}|${p.midi}`;
    if (znane.has(id)) continue;
    znane.add(id);
    // Dźwięk z dwoma zapisami (fis/ges) dzieli wagę na pół, żeby znaki nie wypierały dźwięków bez znaków.
    const zapisy = zZapisem.filter((x) => x.struna === p.struna && x.prog === p.prog).length;
    kandydaci.push({ p, id, waga: bezpiecznaWaga(waga, klucz) / zapisy });
  }
  const wybrane = [];
  const uzyte = new Set();
  let poprzedni = null;
  for (let n = 0; n < DLUGOSC_RUNDY; n++) {
    let mozliwi = kandydaci.filter((k) => k.id !== poprzedni);
    const nowe = mozliwi.filter((k) => !uzyte.has(k.id));
    if (nowe.length > 0) mozliwi = nowe;
    const k = mozliwi[wybierzWazony(mozliwi.map((m) => m.waga), rng)];
    uzyte.add(k.id);
    poprzedni = k.id;
    wybrane.push(k.p);
  }
  return wybrane.map((p) => ({ ...p }));
}

// Klucz umiejętności w silniku postępu: co uczeń właśnie ćwiczył.
export function kluczUmiejetnosci(pytanie, dane) {
  if (pytanie.rodzaj === "dzwiek") return `sluch:${pytanie.klasa}`;
  if (pytanie.rodzaj === "nutka") {
    const n = nutaPytania(pytanie, dane);
    return `nuta:${n.pozycja}:${n.znak || "-"}`;
  }
  return `miejsce:${pytanie.struna}-${pytanie.prog}`;
}

// Dla quizów z nazwami odpowiedź to numer klasy dźwięku. Dla „progi” to {struna, prog}.
export function sprawdz(pytanie, odpowiedz) {
  if (pytanie.rodzaj === "progi") {
    return Boolean(odpowiedz) && odpowiedz.struna === pytanie.struna && odpowiedz.prog === pytanie.prog;
  }
  return odpowiedz === pytanie.klasa;
}

// Nazwa dźwięku w zapisie z pytania (np. „fis” albo „ges”).
export function nazwaDzwieku(pytanie, dane) {
  const k = klasaZDanych(dane, pytanie.klasa);
  return pytanie.zapis === "bemol" && k.nazwa_b ? k.nazwa_b : k.nazwa;
}

// Nuta do narysowania: {pozycja, znak} w zapisie z pytania.
export function nutaPytania(pytanie, dane) {
  const m = miejsceZDanych(dane, pytanie.struna, pytanie.prog);
  const zapis = pytanie.zapis === "bemol" && m.pieciolinia_b ? m.pieciolinia_b : m.pieciolinia;
  return { pozycja: zapis.pozycja, znak: zapis.znak };
}

// Przyciski odpowiedzi: nazwy możliwe na poziomie, w kolejności gamy.
export function przyciskiKlas(rodzaj, trudnosc, dane) {
  const klasy = rodzaj === "dzwiek" ? klasySluchu(trudnosc) : [...new Set(miejscaPoziomu(trudnosc, dane).map((m) => m.klasa))];
  return klasy
    .slice()
    .sort((a, b) => a - b)
    .map((k) => ({ klasa: k, przycisk: klasaZDanych(dane, k).przycisk }));
}

// odpowiedzi: tablica {pytanie, dobrze}. Zwraca unikalne nazwy źle odgadniętych dźwięków.
export function listaDoPowtorki(odpowiedzi, dane) {
  const nazwy = [];
  for (const o of odpowiedzi) {
    if (o.dobrze) continue;
    const nazwa = nazwaDzwieku(o.pytanie, dane);
    if (!nazwy.includes(nazwa)) nazwy.push(nazwa);
  }
  return nazwy;
}

// Czas na jedną odpowiedź, w sekundach.
export function limitCzasu(trudnosc) {
  return POZIOMY[sprawdzTrudnosc(trudnosc)].czasS;
}

// Ile milisekund zostało. Czas płynie tylko wtedy, gdy widać pytanie.
export function odlicz(zostalo, uplynelo, widoczne) {
  return widoczne ? Math.max(0, zostalo - Math.min(250, uplynelo)) : zostalo;
}

function poprawnyWynik(w) {
  return Boolean(w) && Number.isFinite(w.wynik) && Number.isFinite(w.czas);
}

export function kluczWyniku(rodzaj, trudnosc) {
  return `${rodzaj}.${sprawdzTrudnosc(trudnosc)}`;
}

export function opisWyniku(w) {
  return poprawnyWynik(w) ? `${w.wynik} z ${DLUGOSC_RUNDY}, ${Math.round(w.czas)} s` : "";
}

const KOLEJNOSC_TRUDNOSCI = ["latwy", "sredni", "trudny"];
const najwyzej = (t, poziom) => KOLEJNOSC_TRUDNOSCI.indexOf(t) <= KOLEJNOSC_TRUDNOSCI.indexOf(poziom);

function trudnoscMiejsca(m) {
  if (m.prog > 5) return "trudny";
  if (m.prog > 3 || m.nazwa_b !== null) return "sredni";
  return "latwy";
}

// Pytanie dla klucza umiejętności albo null (np. klucze z ćwiczeń z mikrofonem).
function pytanieZKlucza(klucz, dane) {
  const [rodzaj, a, b] = klucz.split(":");
  if (rodzaj === "miejsce") {
    const [s, pr] = a.split("-").map(Number);
    const m = dane.miejsca.find((x) => x.struna === s && x.prog === pr);
    return m ? { p: { rodzaj: "nazwa", struna: m.struna, prog: m.prog, midi: m.midi, klasa: m.klasa, zapis: "krzyzyk" }, t: trudnoscMiejsca(m) } : null;
  }
  if (rodzaj === "nuta") {
    const pozycja = Number(a);
    const znak = b === "-" ? null : b;
    for (const m of dane.miejsca) {
      const zapis = m.pieciolinia.pozycja === pozycja && m.pieciolinia.znak === znak ? "krzyzyk" : m.pieciolinia_b && m.pieciolinia_b.pozycja === pozycja && m.pieciolinia_b.znak === znak ? "bemol" : null;
      if (zapis) return { p: { rodzaj: "nutka", struna: m.struna, prog: m.prog, midi: m.midi, klasa: m.klasa, zapis }, t: trudnoscMiejsca(m) };
    }
    return null;
  }
  if (rodzaj === "sluch") {
    const q = dane.dzwiek.pytania.find((x) => x.klasa === Number(a));
    if (!q) return null;
    const t = klasySluchu("latwy").includes(q.klasa) ? "latwy" : klasySluchu("sredni").includes(q.klasa) ? "sredni" : "trudny";
    return { p: { rodzaj: "dzwiek", struna: q.struna, prog: q.prog, midi: q.midi, klasa: q.klasa, zapis: "krzyzyk" }, t };
  }
  return null;
}

// Zaległe umiejętności, które da się ćwiczyć na poziomie ucznia (trudniejsze czekają, aż uczeń sam podniesie poziom).
export function dopasujDoPoziomu(klucze, trudnosc, dane) {
  const poziom = sprawdzTrudnosc(trudnosc);
  return klucze.filter((k) => {
    const w = pytanieZKlucza(k, dane);
    return w !== null && najwyzej(w.t, poziom);
  });
}

// Runda powtórki na poziomie ucznia: zaległe umiejętności z tego poziomu + dopełnienie losowe.
export function rundaPowtorki(klucze, trudnoscProfilu, dane, rng, waga = () => 1) {
  const trudnosc = sprawdzTrudnosc(trudnoscProfilu);
  const wybrane = [];
  const znane = new Set();
  for (const k of dopasujDoPoziomu(klucze, trudnosc, dane)) {
    if (wybrane.length >= DLUGOSC_RUNDY) break;
    if (znane.has(k)) continue;
    znane.add(k);
    wybrane.push(pytanieZKlucza(k, dane).p);
  }
  let proby = 0;
  while (wybrane.length < DLUGOSC_RUNDY && proby < 50) {
    proby++;
    const rodzaj = RODZAJE[Math.min(RODZAJE.length - 1, Math.floor(rng() * RODZAJE.length))];
    for (const p of losujRunde(rodzaj, trudnosc, dane, rng, waga)) {
      const k = kluczUmiejetnosci(p, dane);
      if (znane.has(k)) continue;
      znane.add(k);
      wybrane.push(p);
      break;
    }
  }
  for (let i = wybrane.length - 1; i > 0; i--) {
    const j = Math.min(i, Math.floor(rng() * (i + 1)));
    [wybrane[i], wybrane[j]] = [wybrane[j], wybrane[i]];
  }
  return { trudnosc, pytania: wybrane.map((p) => ({ ...p, trudnosc })) };
}
