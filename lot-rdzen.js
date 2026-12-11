// „Nuty w locie”: nuty płyną po pięciolinii w stronę klucza; trzeba je nazwać, zanim dolecą.
// Czysty rdzeń: upływ czasu (dtMs) i nowe pytania przychodzą z zewnątrz.

export const ZYCIA = 3;
export const USTAWIENIA_LOTU = Object.freeze({
  latwy: Object.freeze({ czasLotuMs: 8000, odstepMs: 3200 }),
  sredni: Object.freeze({ czasLotuMs: 6000, odstepMs: 2400 }),
  trudny: Object.freeze({ czasLotuMs: 4500, odstepMs: 1700 }),
});
const MAKS_NUT = 4;
const PCHNIECIE = 0.15; // zła odpowiedź przybliża nutę do klucza
const PRZYSPIESZENIE = 1.08; // co 5 trafień
const MAKS_TEMPO = 2;

export function nowyLot(trudnosc) {
  return { trudnosc, nuty: [], doNastepnej: 0, zycia: ZYCIA, wynik: 0, seria: 0, najdluzszaSeria: 0, tempo: 1, nastepneId: 1, koniec: false };
}

// Nuta najbliżej klucza (na nią odpowiada uczeń) albo undefined.
export const pierwsza = (stan) => stan.nuty.reduce((a, n) => (!a || n.postep > a.postep ? n : a), undefined);

export function krokLotu(stan, dtMs, nowaNuta) {
  if (stan.koniec) return { stan, zdarzenia: [] };
  const u = USTAWIENIA_LOTU[stan.trudnosc];
  const zdarzenia = [];
  const dt = Math.max(0, dtMs) * stan.tempo;
  let s = { ...stan, nuty: stan.nuty.map((n) => ({ ...n, postep: n.postep + dt / u.czasLotuMs })) };
  for (const n of s.nuty.filter((x) => x.postep >= 1)) {
    zdarzenia.push({ typ: "ucieczka", id: n.id, p: n.p });
    s.zycia -= 1;
    s.seria = 0;
  }
  s.nuty = s.nuty.filter((x) => x.postep < 1);
  if (s.zycia <= 0) {
    s = { ...s, zycia: 0, koniec: true, nuty: [] };
    zdarzenia.push({ typ: "koniec" });
    return { stan: s, zdarzenia };
  }
  s.doNastepnej -= dt;
  if (s.doNastepnej <= 0 && s.nuty.length < MAKS_NUT) {
    const id = s.nastepneId;
    s.nuty = [...s.nuty, { id, p: nowaNuta(), postep: 0 }];
    s.nastepneId += 1;
    s.doNastepnej = u.odstepMs;
    zdarzenia.push({ typ: "nowa", id });
  }
  return { stan: s, zdarzenia };
}

// zgodna(pytanie, klasa) → czy to dobra nazwa. Zwraca {stan, zdarzenie: {typ: "trafienie"|"pudlo", id, p} | null}.
export function odpowiedzLotu(stan, klasa, zgodna) {
  const cel = pierwsza(stan);
  if (stan.koniec || !cel) return { stan, zdarzenie: null };
  if (zgodna(cel.p, klasa)) {
    const wynik = stan.wynik + 1;
    const seria = stan.seria + 1;
    const tempo = wynik % 5 === 0 ? Math.min(MAKS_TEMPO, stan.tempo * PRZYSPIESZENIE) : stan.tempo;
    // Pusta pięciolinia po zbiciu ostatniej nuty: następna pojawia się od razu.
    const nuty = stan.nuty.filter((n) => n.id !== cel.id);
    return {
      stan: { ...stan, nuty, wynik, seria, najdluzszaSeria: Math.max(stan.najdluzszaSeria, seria), tempo, doNastepnej: nuty.length ? stan.doNastepnej : 0 },
      zdarzenie: { typ: "trafienie", id: cel.id, p: cel.p },
    };
  }
  return {
    stan: { ...stan, seria: 0, nuty: stan.nuty.map((n) => (n.id === cel.id ? { ...n, postep: Math.min(0.999, n.postep + PCHNIECIE) } : n)) },
    zdarzenie: { typ: "pudlo", id: cel.id, p: cel.p },
  };
}
