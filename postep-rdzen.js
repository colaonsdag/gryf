// Silnik postępu: punkty, powtórki (pudełka Leitnera), opanowanie, rangi, seria dni, cel dnia, odznaki.
// Czyste funkcje: dzień przychodzi parametrem („YYYY-MM-DD”), profil wejściowy nie jest zmieniany.

import { POZIOMY, sprawdzTrudnosc } from "./trudnosc-rdzen.js";

export const INTERWALY_DNI = [0, 1, 2, 4, 8, 16];
const PROG_OPANOWANIA = 0.6;
const MAKS_CZAS_ODPOWIEDZI_MS = 30000; // do czasu nauki liczymy najwyżej tyle na jedną odpowiedź

// ——— Daty ———

const dwie = (n) => String(n).padStart(2, "0");

export function kluczDnia(data) {
  return `${data.getFullYear()}-${dwie(data.getMonth() + 1)}-${dwie(data.getDate())}`;
}

function naUtc(klucz) {
  const [r, m, d] = klucz.split("-").map(Number);
  return Date.UTC(r, m - 1, d);
}

function zUtc(ms) {
  const d = new Date(ms);
  return `${d.getUTCFullYear()}-${dwie(d.getUTCMonth() + 1)}-${dwie(d.getUTCDate())}`;
}

export function dodajDni(klucz, n) {
  return zUtc(naUtc(klucz) + n * 864e5);
}

export function roznicaDni(a, b) {
  return Math.round((naUtc(b) - naUtc(a)) / 864e5);
}

// Tydzień ISO (od poniedziałku), np. „2026-W50”.
export function kluczTygodnia(klucz) {
  const d = new Date(naUtc(klucz));
  const dzienTyg = (d.getUTCDay() + 6) % 7;
  d.setUTCDate(d.getUTCDate() - dzienTyg + 3); // czwartek tego tygodnia
  const rok = d.getUTCFullYear();
  const tydzien = 1 + Math.floor((d - Date.UTC(rok, 0, 1)) / 864e5 / 7);
  return `${rok}-W${dwie(tydzien)}`;
}

// ——— Punkty ———

export function mnoznikSerii(seria) {
  return seria >= 10 ? 3 : seria >= 5 ? 2 : 1;
}

export function punktyZaOdpowiedz({ dobrze, trudnosc, seria = 0, czasMs = Infinity }) {
  if (!dobrze) return 0;
  const bonus = czasMs < 2000 ? 5 : czasMs < 4000 ? 2 : 0;
  return (10 + bonus) * POZIOMY[sprawdzTrudnosc(trudnosc)].mnoznik * mnoznikSerii(seria);
}

// ——— Rangi ———

export const RANGI = Object.freeze([
  { nazwa: "Adept", od: 0 },
  { nazwa: "Uczeń strun", od: 300 },
  { nazwa: "Grajek", od: 1000 },
  { nazwa: "Muzyk", od: 2500 },
  { nazwa: "Mistrz progów", od: 5000 },
  { nazwa: "Mistrz gryfu", od: 10000 },
  { nazwa: "Wirtuoz", od: 20000 },
]);

export function ranga(punkty) {
  let indeks = 0;
  for (let i = 0; i < RANGI.length; i++) if (punkty >= RANGI[i].od) indeks = i;
  const nastepna = RANGI[indeks + 1] || null;
  return {
    indeks,
    nazwa: RANGI[indeks].nazwa,
    od: RANGI[indeks].od,
    nastepna,
    doNastepnej: nastepna ? nastepna.od - punkty : 0,
    procent: nastepna ? Math.round((100 * (punkty - RANGI[indeks].od)) / (nastepna.od - RANGI[indeks].od)) : 100,
  };
}

// ——— Opanowanie i powtórki ———

export function opanowanie(stan) {
  if (!stan) return 0;
  const proby = (stan.dobrze || 0) + (stan.zle || 0);
  const trafnosc = proby > 0 ? stan.dobrze / proby : 0;
  return 0.7 * ((stan.pudelko || 0) / 5) + 0.3 * trafnosc;
}

export function wagaPowtorki(stan, dzis) {
  if (!stan) return 3;
  if (!stan.termin || stan.termin <= dzis) {
    const zaleglosc = stan.termin ? roznicaDni(stan.termin, dzis) : 0;
    return 4 + Math.min(6, zaleglosc);
  }
  return 1 / (1 + stan.pudelko);
}

export function doPowtorki(profil, dzis, ile = 10) {
  return Object.entries(profil.umiejetnosci)
    .filter(([, s]) => !s.termin || s.termin <= dzis)
    .map(([k, s]) => ({ k, w: wagaPowtorki(s, dzis), o: opanowanie(s) }))
    .sort((a, b) => b.w - a.w || a.o - b.o || (a.k < b.k ? -1 : 1))
    .slice(0, ile)
    .map((x) => x.k);
}

// ——— Dzień i seria ———

export function postepDnia(profil, dzis) {
  const punkty = (profil.dni[dzis] && profil.dni[dzis].punkty) || 0;
  const cel = profil.ustawienia.celDnia;
  return { punkty, cel, procent: Math.min(100, Math.round((100 * punkty) / cel)), gotowe: punkty >= cel };
}

function lukaWybaczona(seria, dzis) {
  return seria.ochrona !== kluczTygodnia(dzis);
}

export function seriaAktualna(profil, dzis) {
  const s = profil.seria;
  if (!s.ostatniDzien) return 0;
  const r = roznicaDni(s.ostatniDzien, dzis);
  if (r <= 1) return s.dlugosc;
  if (r === 2 && lukaWybaczona(s, dzis)) return s.dlugosc;
  return 0;
}

function zaliczDzien(seria, dzis) {
  if (seria.ostatniDzien === dzis) return seria;
  const s = { ...seria };
  const r = s.ostatniDzien ? roznicaDni(s.ostatniDzien, dzis) : Infinity;
  if (r === 1) s.dlugosc += 1;
  else if (r === 2 && lukaWybaczona(s, dzis)) {
    s.dlugosc += 1;
    s.ochrona = kluczTygodnia(dzis);
  } else s.dlugosc = 1;
  s.ostatniDzien = dzis;
  s.najdluzsza = Math.max(s.najdluzsza, s.dlugosc);
  return s;
}

// ——— Odznaki ———

const MIEJSCA_I_POZYCJI = [[1, 0], [1, 1], [1, 3], [2, 0], [2, 1], [2, 3], [3, 0], [3, 2], [4, 0], [4, 2], [4, 3], [5, 0], [5, 2], [5, 3], [6, 0], [6, 1], [6, 3]];
const zakres = (n) => Array.from({ length: n }, (_, i) => i);
const opanowane = (p, klucze) => klucze.every((k) => opanowanie(p.umiejetnosci[k]) >= PROG_OPANOWANIA);
const miejsca = (lista) => lista.map(([s, pr]) => `miejsce:${s}-${pr}`);
const sumaDni = (p, pole) => Object.values(p.dni).reduce((a, d) => a + (d[pole] || 0), 0);
const STRUNY = [1, 2, 3, 4, 5, 6];

export const ODZNAKI = Object.freeze([
  { id: "pierwsze-kroki", nazwa: "Pierwsze kroki", opis: "10 dobrych odpowiedzi", ikona: "kroki", sprawdz: (p) => sumaDni(p, "dobre") >= 10 },
  { id: "puste-struny", nazwa: "Puste struny", opis: "Opanuj wszystkie puste struny", ikona: "struny", sprawdz: (p) => opanowane(p, miejsca(STRUNY.map((s) => [s, 0]))) },
  { id: "i-pozycja", nazwa: "Pierwsza pozycja", opis: "Opanuj dźwięki do III progu", ikona: "gryf", sprawdz: (p) => opanowane(p, miejsca(MIEJSCA_I_POZYCJI)) },
  { id: "piaty-prog", nazwa: "Zdobywca V progu", opis: "Opanuj V próg na wszystkich strunach", ikona: "kotwica", sprawdz: (p) => opanowane(p, miejsca(STRUNY.map((s) => [s, 5]))) },
  { id: "dwunasty-prog", nazwa: "Oktawa w górę", opis: "Opanuj XII próg na wszystkich strunach", ikona: "kotwica", sprawdz: (p) => opanowane(p, miejsca(STRUNY.map((s) => [s, 12]))) },
  { id: "caly-gryf", nazwa: "Władca gryfu", opis: "Opanuj cały gryf do XII progu", ikona: "korona", sprawdz: (p) => opanowane(p, miejsca(STRUNY.flatMap((s) => zakres(13).map((pr) => [s, pr])))) },
  { id: "nutki-20", nazwa: "Czytelnik nut", opis: "Opanuj 20 nut na pięciolinii", ikona: "nuta", sprawdz: (p) => Object.entries(p.umiejetnosci).filter(([k, s]) => k.startsWith("nuta:") && opanowanie(s) >= PROG_OPANOWANIA).length >= 20 },
  { id: "ucho", nazwa: "Złote ucho", opis: "Rozpoznaj ze słuchu wszystkie 12 dźwięków", ikona: "ucho", sprawdz: (p) => opanowane(p, zakres(12).map((k) => `sluch:${k}`)) },
  { id: "seria-3", nazwa: "Trzy dni z rzędu", opis: "Ćwicz 3 dni z rzędu", ikona: "plomien", sprawdz: (p) => p.seria.najdluzsza >= 3 },
  { id: "seria-7", nazwa: "Cały tydzień", opis: "Ćwicz 7 dni z rzędu", ikona: "plomien", sprawdz: (p) => p.seria.najdluzsza >= 7 },
  { id: "seria-30", nazwa: "Miesiąc z gitarą", opis: "Ćwicz 30 dni z rzędu", ikona: "plomien", sprawdz: (p) => p.seria.najdluzsza >= 30 },
  { id: "cel-dnia", nazwa: "Cel osiągnięty", opis: "Zdobądź dzienny cel punktów", ikona: "tarcza", sprawdz: (p) => Object.values(p.dni).some((d) => d.punkty >= p.ustawienia.celDnia) },
  { id: "bez-pomylki", nazwa: "Bez pomyłki", opis: "Runda quizu bez jednego błędu", ikona: "gwiazda", sprawdz: (p, k) => Boolean(k.ukonczenie && k.ukonczenie.rodzaj === "quiz" && k.ukonczenie.wynik === k.ukonczenie.maks) },
  { id: "blyskawica", nazwa: "Błyskawica", opis: "Bezbłędna runda na poziomie trudniejszym", ikona: "piorun", sprawdz: (p, k) => Boolean(k.ukonczenie && k.ukonczenie.rodzaj === "quiz" && k.ukonczenie.trudnosc === "trudny" && k.ukonczenie.wynik === k.ukonczenie.maks) },
  { id: "wszechstronny", nazwa: "Wszechstronny", opis: "Ukończ każdy z czterech quizów", ikona: "kompas", sprawdz: (p) => ["dzwiek", "nutka", "nazwa", "progi"].every((r) => Object.keys(p.rekordy).some((k) => k.startsWith(`${r}.`))) },
  { id: "tysiac", nazwa: "Tysiąc punktów", opis: "Zbierz 1000 punktów", ikona: "medal", sprawdz: (p) => p.punkty >= 1000 },
  { id: "pracus", nazwa: "Pracuś", opis: "Udziel 500 odpowiedzi", ikona: "kroki", sprawdz: (p) => sumaDni(p, "odpowiedzi") >= 500 },
]);

function nadajOdznaki(p, kontekst) {
  const nowe = [];
  for (const o of ODZNAKI) {
    if (p.odznaki[o.id]) continue;
    if (o.sprawdz(p, kontekst)) {
      p.odznaki[o.id] = kontekst.dzis;
      nowe.push({ rodzaj: "odznaka", id: o.id });
    }
  }
  return nowe;
}

// Wspólne dla odpowiedzi i ukończeń: punkty, nagrody za rangę, cel i serię.
function dodajPunkty(p, ile, dzis) {
  const dzien = p.dni[dzis] || { punkty: 0, odpowiedzi: 0, dobre: 0, ms: 0 };
  p.dni[dzis] = { ...dzien, punkty: dzien.punkty + ile };
  p.punkty += ile;
}

function nagrodyZmian(przed, po, dzis) {
  const nagrody = [];
  const r0 = ranga(przed.punkty).indeks;
  const r1 = ranga(po.punkty).indeks;
  if (r1 > r0) nagrody.push({ rodzaj: "ranga", indeks: r1 });
  if (!postepDnia(przed, dzis).gotowe && postepDnia(po, dzis).gotowe) nagrody.push({ rodzaj: "cel" });
  if (po.seria.ostatniDzien === dzis && przed.seria.ostatniDzien !== dzis) nagrody.push({ rodzaj: "seria", dlugosc: po.seria.dlugosc });
  return nagrody;
}

// ——— Zdarzenia ———

export function zastosujOdpowiedz(profil, { umiejetnosc, dobrze, czasMs = 0, trudnosc = "latwy", seria = 0, dzis }) {
  const p = structuredClone(profil);
  const punkty = punktyZaOdpowiedz({ dobrze, trudnosc, seria, czasMs });
  if (umiejetnosc) {
    const s = p.umiejetnosci[umiejetnosc] || { pudelko: 0, termin: null, dobrze: 0, zle: 0, ostatnio: null };
    // Pudełko rośnie tylko, gdy przyszedł termin: wkuwanie w jeden dzień nie daje opanowania.
    const wTerminie = !s.termin || s.termin <= dzis;
    const pudelko = !dobrze ? 1 : wTerminie ? Math.min(5, s.pudelko + 1) : s.pudelko;
    p.umiejetnosci[umiejetnosc] = {
      pudelko,
      termin: !dobrze ? dzis : wTerminie ? dodajDni(dzis, INTERWALY_DNI[pudelko]) : s.termin,
      dobrze: s.dobrze + (dobrze ? 1 : 0),
      zle: s.zle + (dobrze ? 0 : 1),
      ostatnio: dzis,
    };
  }
  const dzien = p.dni[dzis] || { punkty: 0, odpowiedzi: 0, dobre: 0, ms: 0 };
  p.dni[dzis] = {
    ...dzien,
    odpowiedzi: dzien.odpowiedzi + 1,
    dobre: dzien.dobre + (dobrze ? 1 : 0),
    ms: dzien.ms + Math.min(MAKS_CZAS_ODPOWIEDZI_MS, Math.max(0, czasMs || 0)),
  };
  dodajPunkty(p, punkty, dzis);
  if (dobrze) p.seria = zaliczDzien(p.seria, dzis);
  const nagrody = [...nagrodyZmian(profil, p, dzis), ...nadajOdznaki(p, { dzis })];
  return { profil: p, punkty, nagrody };
}

// rodzaj: "quiz" | "gra" | "lekcja" | "boss". wynik/maks: ile dobrze z ilu; punkty: zdobyte w rundzie.
export function zastosujUkonczenie(profil, { rodzaj, id, trudnosc = "latwy", wynik = 0, maks = 0, czas = 0, punkty = 0, gwiazdki = 0, dzis }) {
  const p = structuredClone(profil);
  const mnoznik = POZIOMY[sprawdzTrudnosc(trudnosc)].mnoznik;
  const nagrody = [];
  let premia = 0;
  if (rodzaj === "quiz" || rodzaj === "gra") {
    // Premia rośnie z wynikiem: 2 pkt za każdą dobrą odpowiedź, 50 za bezbłędną rundę (× poziom).
    if (rodzaj === "quiz") premia = (maks > 0 && wynik === maks ? 50 : 2 * Math.max(0, wynik)) * mnoznik;
    const stary = p.rekordy[id];
    const lepszy = !stary || wynik > stary.wynik || (wynik === stary.wynik && (punkty > stary.punkty || (punkty === stary.punkty && czas < stary.czas)));
    if (lepszy) {
      p.rekordy[id] = { wynik, czas, punkty };
      if (stary) nagrody.push({ rodzaj: "rekord", klucz: id });
      else if (wynik > 0) nagrody.push({ rodzaj: "rekord", klucz: id, pierwszy: true });
    }
  } else if (rodzaj === "lekcja") {
    if (!p.akademia.lekcje[id]) premia = 50;
    p.akademia.lekcje[id] = dzis;
  } else if (rodzaj === "boss") {
    const procent = maks > 0 ? Math.round((100 * wynik) / maks) : 0;
    const stary = p.akademia.bossy[id];
    if (!stary || procent > stary.procent) {
      premia = 100 * Math.max(0, gwiazdki - (stary ? stary.gwiazdki : 0));
      p.akademia.bossy[id] = { procent, gwiazdki: Math.max(gwiazdki, stary ? stary.gwiazdki : 0) };
    }
  }
  dodajPunkty(p, premia, dzis);
  nagrody.push(...nagrodyZmian(profil, p, dzis), ...nadajOdznaki(p, { dzis, ukonczenie: { rodzaj, id, trudnosc, wynik, maks } }));
  return { profil: p, premia, nagrody };
}
