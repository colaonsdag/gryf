// Rachunki quizów bez przeglądarki: losowanie rundy, sprawdzanie, wynik, powtórki.
// Losowość tylko przez parametr rng (funkcja zwracająca liczbę z przedziału [0, 1)).

export const RODZAJE = ["dzwiek", "nutka", "nazwa", "progi"];
export const DLUGOSC_RUNDY = 10;

function miejsceZDanych(dane, struna, prog) {
  return dane.miejsca.find((m) => m.struna === struna && m.prog === prog);
}

function klasaZDanych(dane, klasa) {
  return dane.klasy.find((k) => k.klasa === klasa);
}

function pula(rodzaj, poziom, dane) {
  if (rodzaj === "dzwiek") {
    const klasy = dane.dzwiek.poziomy.find((p) => p.poziom === poziom).klasy;
    return dane.dzwiek.pytania
      .filter((q) => klasy.includes(q.klasa))
      .map((q) => ({ id: `${q.klasa}:${q.midi}`, struna: q.struna, prog: q.prog, midi: q.midi, klasa: q.klasa }));
  }
  const miejsca = dane.poziomy.find((p) => p.poziom === poziom).miejsca;
  return miejsca.map(([struna, prog]) => {
    const m = miejsceZDanych(dane, struna, prog);
    return { id: `${struna}-${prog}`, struna, prog, midi: m.midi, klasa: m.klasa };
  });
}

function indeks(rng, ile) {
  return Math.min(ile - 1, Math.floor(rng() * ile));
}

function potasuj(tablica, rng) {
  const t = tablica.slice();
  for (let i = t.length - 1; i > 0; i--) {
    const j = indeks(rng, i + 1);
    [t[i], t[j]] = [t[j], t[i]];
  }
  return t;
}

export function losujRunde(rodzaj, poziom, dane, rng) {
  const wszystkie = pula(rodzaj, poziom, dane);
  let wybrane;
  if (wszystkie.length >= DLUGOSC_RUNDY) {
    wybrane = potasuj(wszystkie, rng).slice(0, DLUGOSC_RUNDY);
  } else {
    wybrane = [];
    let poprzednie = null;
    for (let k = 0; k < DLUGOSC_RUNDY; k++) {
      const kandydaci = wszystkie.filter((q) => q.id !== poprzednie);
      const q = kandydaci[indeks(rng, kandydaci.length)];
      wybrane.push(q);
      poprzednie = q.id;
    }
  }
  return wybrane.map((q) => {
    const maBemol = klasaZDanych(dane, q.klasa).nazwa_b !== null;
    const losowyZapis = rodzaj === "nutka" || rodzaj === "progi";
    const zapis = losowyZapis && maBemol && rng() < 0.5 ? "bemol" : "krzyzyk";
    return { rodzaj, poziom, struna: q.struna, prog: q.prog, midi: q.midi, klasa: q.klasa, zapis };
  });
}

// Dla quizów z nazwami odpowiedź to numer klasy dźwięku. Dla „progi” to {struna, prog}.
export function sprawdz(pytanie, odpowiedz) {
  if (pytanie.rodzaj === "progi") {
    return Boolean(odpowiedz) && odpowiedz.struna === pytanie.struna && odpowiedz.prog === pytanie.prog;
  }
  return odpowiedz === pytanie.klasa;
}

export function czyWyzej(wynik, poziom) {
  return wynik >= 9 && poziom < 4;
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
export function przyciskiKlas(rodzaj, poziom, dane) {
  const klasy =
    rodzaj === "dzwiek"
      ? dane.dzwiek.poziomy.find((p) => p.poziom === poziom).klasy
      : dane.poziomy.find((p) => p.poziom === poziom).klasy;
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

// Zwraca nowy obiekt z największym wynikiem dla quizu i poziomu.
export function zaktualizujNajlepszy(wyniki, rodzaj, poziom, wynik) {
  const klucz = `${rodzaj}.${poziom}`;
  const kopia = { ...(wyniki || {}) };
  const stary = Number.isFinite(kopia[klucz]) ? kopia[klucz] : -1;
  kopia[klucz] = Math.max(stary, wynik);
  return kopia;
}
