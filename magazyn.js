// Zapis dokumentu z profilami w przeglądarce. Gdy localStorage nie działa (np. tryb prywatny),
// aplikacja działa dalej w pamięci, a trwaly === false mówi interfejsowi, żeby uprzedził ucznia.

import { migruj } from "./magazyn-rdzen.js";
import { wczytaj } from "./pamiec.js";

export const KLUCZ = "gryf.dane";

function dostepny() {
  try {
    const k = "gryf.test";
    localStorage.setItem(k, "1");
    localStorage.removeItem(k);
    return true;
  } catch {
    return false;
  }
}

export function wczytajDokument(teraz = Date.now()) {
  const trwaly = dostepny();
  let surowy = null;
  try {
    surowy = trwaly ? localStorage.getItem(KLUCZ) : null;
  } catch {
    surowy = null;
  }
  const stare = surowy === null ? { wyniki: wczytaj("gryf.wyniki", null) } : {};
  return { dokument: migruj(surowy, stare, teraz), trwaly };
}

export function zapiszDokument(dokument) {
  try {
    localStorage.setItem(KLUCZ, JSON.stringify(dokument));
    return true;
  } catch {
    return false;
  }
}

// Prośba, żeby przeglądarka nie usuwała danych przy braku miejsca. Brak funkcji to nie błąd.
export async function poprosOTrwalosc() {
  try {
    if (!navigator.storage || typeof navigator.storage.persist !== "function") return false;
    if (await navigator.storage.persisted()) return true;
    return await navigator.storage.persist();
  } catch {
    return false;
  }
}
