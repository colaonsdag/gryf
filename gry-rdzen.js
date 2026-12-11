// Gry na czas: Blitz (60 s, ile się da) i Pojedynek (dwie osoby na jednym urządzeniu).
// Czysty rdzeń: czas przychodzi parametrem, stan jest kopiowany przy każdym kroku.

export const CZAS_BLITZU_MS = 60000;
export const KARA_MS = 2000; // zła odpowiedź w Blitzu zabiera czas, żeby nie opłacało się zgadywać

export function nowyBlitz(trudnosc, teraz) {
  return { trudnosc, koniec: teraz + CZAS_BLITZU_MS, wynik: 0, bledy: 0, seria: 0, najdluzszaSeria: 0, skonczony: false };
}

export const pozostalo = (stan, tMs) => Math.max(0, stan.koniec - tMs);

export function krokBlitz(stan, { dobrze, tMs }) {
  if (stan.skonczony) return stan;
  if (tMs >= stan.koniec) return { ...stan, skonczony: true };
  const s = { ...stan };
  if (dobrze) {
    s.wynik += 1;
    s.seria += 1;
    s.najdluzszaSeria = Math.max(s.najdluzszaSeria, s.seria);
  } else {
    s.bledy += 1;
    s.seria = 0;
    s.koniec -= KARA_MS;
    if (tMs >= s.koniec) s.skonczony = true;
  }
  return s;
}

export function wynikBlitz(stan) {
  const razem = stan.wynik + stan.bledy;
  return { wynik: stan.wynik, bledy: stan.bledy, celnosc: razem ? Math.round((100 * stan.wynik) / razem) : 0, najdluzszaSeria: stan.najdluzszaSeria };
}

// ——— Pojedynek ———

export function nowyPojedynek(imiona, rundy = 5) {
  return {
    rundy,
    tura: 0,
    gracze: imiona.map((imie, i) => ({ imie: String(imie || "").trim() || `Gracz ${i + 1}`, punkty: 0, dobre: 0, czasMs: 0 })),
  };
}

export const ktoTeraz = (stan) => stan.tura % 2;
export const koniecPojedynku = (stan) => stan.tura >= stan.rundy * 2;

// 10 punktów za dobrą odpowiedź i do 10 za szybkość (jeden mniej za każdą rozpoczętą sekundę).
export function punktyPojedynku({ dobrze, czasMs }) {
  if (!dobrze) return 0;
  return 10 + Math.max(0, 10 - Math.floor(Math.max(0, czasMs) / 1000));
}

export function odpowiedzPojedynek(stan, { dobrze, czasMs }) {
  if (koniecPojedynku(stan)) throw new Error("Pojedynek: koniec gry, nie ma już tur");
  const gracze = stan.gracze.map((g) => ({ ...g }));
  const g = gracze[ktoTeraz(stan)];
  g.punkty += punktyPojedynku({ dobrze, czasMs });
  if (dobrze) g.dobre += 1;
  g.czasMs += Math.max(0, czasMs);
  return { ...stan, gracze, tura: stan.tura + 1 };
}

// Indeks zwycięzcy albo null przy remisie.
export function zwyciezca(stan) {
  const [a, b] = stan.gracze;
  const roznica = b.punkty - a.punkty || b.dobre - a.dobre || a.czasMs - b.czasMs;
  return roznica === 0 ? null : roznica > 0 ? 1 : 0;
}
