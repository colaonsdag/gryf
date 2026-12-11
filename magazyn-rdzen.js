// Dokument z profilami ucznia: schemat, wartości domyślne, migracja ze starej wersji i kopia do pliku.
// Czyste funkcje bez przeglądarki. Każde wejście, nawet zepsute, daje poprawny dokument.

import { sprawdzTrudnosc } from "./trudnosc-rdzen.js";

export const WERSJA = 1;
export const FORMAT_KOPII = "gryf-kopia";
export const MAKS_ROZMIAR_KOPII = 1_000_000;
export const KOLORY_PROFILU = ["morski", "koralowy", "sloneczny", "sliwkowy", "lesny", "niebieski"];
export const MOTYWY = ["auto", "jasny", "scena"];

const DOMYSLNE_USTAWIENIA = Object.freeze({ trudnosc: "latwy", dzwiekiUI: true, motyw: "auto", celDnia: 100, kolory: true });
const CELE_DNIA = [50, 100, 200, 400];

export function nowyProfil({ id, imie = "", kolor = KOLORY_PROFILU[0], teraz = 0 }) {
  return {
    id: String(id),
    imie: String(imie).slice(0, 30),
    kolor: KOLORY_PROFILU.includes(kolor) ? kolor : KOLORY_PROFILU[0],
    utworzono: teraz,
    punkty: 0,
    umiejetnosci: {},
    dni: {},
    seria: { dlugosc: 0, najdluzsza: 0, ostatniDzien: null, ochrona: null },
    odznaki: {},
    rekordy: {},
    akademia: { lekcje: {}, bossy: {} },
    ustawienia: { ...DOMYSLNE_USTAWIENIA },
  };
}

const czyObiekt = (x) => x !== null && typeof x === "object" && !Array.isArray(x);
const liczba = (x, min, max, dom) => (typeof x === "number" && Number.isFinite(x) ? Math.min(max, Math.max(min, x)) : dom);
const dataDnia = (x) => (typeof x === "string" && /^\d{4}-\d{2}-\d{2}$/.test(x) ? x : null);

function poprawUmiejetnosc(u) {
  if (!czyObiekt(u)) return null;
  return {
    pudelko: Math.round(liczba(u.pudelko, 0, 5, 0)),
    termin: dataDnia(u.termin),
    dobrze: Math.round(liczba(u.dobrze, 0, 1e9, 0)),
    zle: Math.round(liczba(u.zle, 0, 1e9, 0)),
    ostatnio: dataDnia(u.ostatnio),
  };
}

function poprawWpisy(obj, popraw) {
  const wynik = {};
  if (!czyObiekt(obj)) return wynik;
  for (const [k, v] of Object.entries(obj)) {
    const p = popraw(v, k);
    if (p !== null) wynik[k] = p;
  }
  return wynik;
}

// Uzupełnia brakujące pola i poprawia złe wartości. Zwraca nowy obiekt.
export function poprawProfil(surowy, id, teraz = 0) {
  const p = nowyProfil({ id, teraz });
  if (!czyObiekt(surowy)) return p;
  if (typeof surowy.imie === "string") p.imie = surowy.imie.slice(0, 30);
  if (KOLORY_PROFILU.includes(surowy.kolor)) p.kolor = surowy.kolor;
  p.utworzono = liczba(surowy.utworzono, 0, 1e15, teraz);
  p.punkty = Math.round(liczba(surowy.punkty, 0, 1e9, 0));
  p.umiejetnosci = poprawWpisy(surowy.umiejetnosci, (v, k) => (/^(miejsce|nuta|sluch|gra):/.test(k) ? poprawUmiejetnosc(v) : null));
  p.dni = poprawWpisy(surowy.dni, (v, k) =>
    dataDnia(k) && czyObiekt(v)
      ? { punkty: liczba(v.punkty, 0, 1e9, 0), odpowiedzi: liczba(v.odpowiedzi, 0, 1e9, 0), dobre: liczba(v.dobre, 0, 1e9, 0), ms: liczba(v.ms, 0, 864e5, 0) }
      : null
  );
  if (czyObiekt(surowy.seria)) {
    const s = surowy.seria;
    p.seria = {
      dlugosc: Math.round(liczba(s.dlugosc, 0, 1e6, 0)),
      najdluzsza: Math.round(liczba(s.najdluzsza, 0, 1e6, 0)),
      ostatniDzien: dataDnia(s.ostatniDzien),
      ochrona: typeof s.ochrona === "string" ? s.ochrona : null,
    };
    p.seria.najdluzsza = Math.max(p.seria.najdluzsza, p.seria.dlugosc);
  }
  p.odznaki = poprawWpisy(surowy.odznaki, (v) => dataDnia(v));
  p.rekordy = poprawWpisy(surowy.rekordy, (v) =>
    czyObiekt(v) && Number.isFinite(v.wynik) ? { wynik: v.wynik, czas: liczba(v.czas, 0, 1e9, 0), punkty: liczba(v.punkty, 0, 1e9, 0) } : null
  );
  if (czyObiekt(surowy.akademia)) {
    p.akademia = {
      lekcje: poprawWpisy(surowy.akademia.lekcje, (v) => (v === true || dataDnia(v) ? v : null)),
      bossy: poprawWpisy(surowy.akademia.bossy, (v) =>
        czyObiekt(v) ? { procent: liczba(v.procent, 0, 100, 0), gwiazdki: Math.round(liczba(v.gwiazdki, 0, 3, 0)) } : null
      ),
    };
  }
  if (czyObiekt(surowy.ustawienia)) {
    const u = surowy.ustawienia;
    p.ustawienia = {
      trudnosc: sprawdzTrudnosc(u.trudnosc),
      dzwiekiUI: typeof u.dzwiekiUI === "boolean" ? u.dzwiekiUI : true,
      motyw: MOTYWY.includes(u.motyw) ? u.motyw : "auto",
      celDnia: CELE_DNIA.includes(u.celDnia) ? u.celDnia : DOMYSLNE_USTAWIENIA.celDnia,
      kolory: typeof u.kolory === "boolean" ? u.kolory : true,
    };
  }
  return p;
}

export { CELE_DNIA };

// Dawne klucze „rodzaj.poziom.limit” (poziomy 1–4) → rekordy „rodzaj.trudnosc”.
function rekordyZeStarych(wyniki) {
  const rekordy = {};
  if (!czyObiekt(wyniki)) return rekordy;
  const poziomNaTrudnosc = { 1: "latwy", 2: "latwy", 3: "sredni", 4: "trudny" };
  for (const [klucz, w] of Object.entries(wyniki)) {
    const m = /^(dzwiek|nutka|nazwa|progi)\.([1-4])\.\d+$/.exec(klucz);
    if (!m || !czyObiekt(w) || !Number.isFinite(w.wynik) || !Number.isFinite(w.czas)) continue;
    const nowy = `${m[1]}.${poziomNaTrudnosc[m[2]]}`;
    const stary = rekordy[nowy];
    if (!stary || w.wynik > stary.wynik || (w.wynik === stary.wynik && w.czas < stary.czas)) {
      rekordy[nowy] = { wynik: w.wynik, czas: w.czas, punkty: 0 };
    }
  }
  return rekordy;
}

function parsuj(surowy) {
  if (typeof surowy !== "string") return surowy;
  try {
    return JSON.parse(surowy);
  } catch {
    return null;
  }
}

// surowy: tekst z localStorage albo obiekt. stare: {wyniki} z dawnych kluczy.
// Czy zapis da się odczytać bez utraty danych (brak zapisu też jest w porządku).
export function czyCzytelny(surowy) {
  if (surowy === null || surowy === undefined) return true;
  const d = parsuj(surowy);
  return czyObiekt(d) && d.wersja === WERSJA && czyObiekt(d.profile) && Object.keys(d.profile).length > 0;
}

export function migruj(surowy, stare = {}, teraz = 0) {
  const d = parsuj(surowy);
  if (czyObiekt(d) && d.wersja === WERSJA && czyObiekt(d.profile)) {
    const profile = {};
    for (const [id, p] of Object.entries(d.profile)) profile[id] = poprawProfil(p, id, teraz);
    const ids = Object.keys(profile);
    if (ids.length > 0) {
      return { wersja: WERSJA, aktywny: typeof d.aktywny === "string" && Object.hasOwn(profile, d.aktywny) ? d.aktywny : ids[0], profile };
    }
  }
  const p = nowyProfil({ id: "p1", teraz });
  p.rekordy = rekordyZeStarych(stare && stare.wyniki);
  return { wersja: WERSJA, aktywny: p.id, profile: { [p.id]: p } };
}

export function eksportuj(profil, teraz = 0) {
  return JSON.stringify({ format: FORMAT_KOPII, wersja: WERSJA, zapisano: new Date(teraz).toISOString(), profil }, null, 1);
}

export function importuj(tekst) {
  if (typeof tekst !== "string" || tekst.length > MAKS_ROZMIAR_KOPII) {
    return { ok: false, blad: "Ten plik jest za duży albo pusty. Wybierz plik kopii Gryfa." };
  }
  const d = parsuj(tekst);
  if (!czyObiekt(d) || d.format !== FORMAT_KOPII) {
    return { ok: false, blad: "To nie jest plik kopii Gryfa. Wybierz plik zapisany przyciskiem „Zapisz kopię”." };
  }
  if (d.wersja !== WERSJA) {
    return { ok: false, blad: "Ta kopia pochodzi z innej wersji Gryfa. Zaktualizuj aplikację i spróbuj jeszcze raz." };
  }
  if (!czyObiekt(d.profil)) {
    return { ok: false, blad: "Plik kopii jest uszkodzony." };
  }
  return { ok: true, profil: poprawProfil(d.profil, typeof d.profil.id === "string" ? d.profil.id : "p1") };
}


