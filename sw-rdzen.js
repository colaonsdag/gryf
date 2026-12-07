// Rachunki service workera bez przeglądarki: nazwy pamięci i wybór źródła odpowiedzi.
// Ten plik jest wklejany do sw.js przy publikacji, więc nie ma tu żadnych dołączanych modułów.

export const PRZEDROSTEK = "gryf-";

export function nazwaPamieci(skrot) {
  return PRZEDROSTEK + skrot;
}

// Pamięci do usunięcia: tylko własne (z przedrostkiem) i tylko inne niż bieżąca.
export function pamieciDoUsuniecia(nazwy, biezaca) {
  return Array.from(nazwy || []).filter((n) => typeof n === "string" && n.startsWith(PRZEDROSTEK) && n !== biezaca);
}

// Ścieżka pliku względem zakresu service workera albo null (inne źródło, adres poza zakresem).
export function plikZAdresu(adres, zakres) {
  let a;
  let z;
  try {
    a = new URL(adres);
    z = new URL(zakres);
  } catch {
    return null;
  }
  if (a.origin !== z.origin) return null;
  const baza = z.pathname.endsWith("/") ? z.pathname : z.pathname + "/";
  if (!a.pathname.startsWith(baza)) return null;
  let reszta = a.pathname.slice(baza.length);
  try {
    reszta = decodeURIComponent(reszta);
  } catch {
    return null;
  }
  return reszta === "" ? "index.html" : reszta;
}

// Czy odpowiedź ma przyjść z pamięci telefonu (tylko GET i tylko pliki z listy wydania).
export function strategia({ metoda, adres, zakres, pliki }) {
  if (metoda !== "GET") return { zrodlo: "siec" };
  const plik = plikZAdresu(adres, zakres);
  if (plik === null || !Array.from(pliki || []).includes(plik)) return { zrodlo: "siec" };
  return { zrodlo: "pamiec", plik };
}
