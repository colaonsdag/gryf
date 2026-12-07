// Zapis ustawień i wyników w przeglądarce. Odporny na brak dostępu i zepsute dane.

export function wczytaj(klucz, domyslne) {
  try {
    const tekst = localStorage.getItem(klucz);
    if (tekst === null) return domyslne;
    return JSON.parse(tekst);
  } catch {
    return domyslne;
  }
}

export function zapisz(klucz, wartosc) {
  try {
    localStorage.setItem(klucz, JSON.stringify(wartosc));
    return true;
  } catch {
    return false;
  }
}
