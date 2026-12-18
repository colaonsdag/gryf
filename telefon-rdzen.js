// Rachunki bez przeglądarki: rodzaj telefonu, rejestracja service workera, instrukcja dodania do ekranu.

const HOSTY_LOKALNE = ["127.0.0.1", "localhost"];

// Service worker rejestrujemy wszędzie poza komputerem programisty (adresy lokalne).
export function czyRejestrowacSw(nazwaHosta) {
  if (typeof nazwaHosta !== "string" || nazwaHosta === "") return false;
  return !HOSTY_LOKALNE.includes(nazwaHosta.toLowerCase());
}

// Z napisu przeglądarki: "iphone" (iPhone, iPad, iPod), "android" albo null.
export function rodzajTelefonu(userAgent) {
  const ua = typeof userAgent === "string" ? userAgent : "";
  if (/iPhone|iPad|iPod/.test(ua)) return "iphone";
  if (/Android/.test(ua)) return "android";
  return null;
}

// Aplikacja na Androida (opakowanie Capacitor) dopisuje ten znacznik do napisu przeglądarki.
export const ZNACZNIK_APLIKACJI = "GryfAplikacja";
export const ADRES_APK = "https://github.com/colaonsdag/gryf/releases/latest/download/gryf.apk";

export function czyAplikacjaAndroid(userAgent) {
  return typeof userAgent === "string" && userAgent.includes(ZNACZNIK_APLIKACJI);
}

// Wersja aplikacji to skrót plików zapisany w sw.js (narzedzia/publikuj.mjs).
export function skrotZSw(tekst) {
  if (typeof tekst !== "string") return null;
  const m = /^const SKROT = "([0-9a-f]{8,64})";$/m.exec(tekst);
  return m ? m[1] : null;
}

// Aplikacja porównuje swój skrót ze skrótem strony. Odłożoną wersję („Później”) pokazujemy ponownie dopiero przy kolejnej.
export function czyPokazacAktualizacje({ lokalny, zdalny, odlozony }) {
  if (!lokalny || !zdalny) return false;
  return lokalny !== zdalny && zdalny !== odlozony;
}

export const ADRES_WERSJI = "https://colaonsdag.github.io/gryf/sw.js";

export function czyPokazacDodaj({ rodzaj, wAplikacji }) {
  return rodzaj !== null && rodzaj !== undefined && !wAplikacji;
}

export function kolejnoscInstrukcji(rodzaj) {
  return rodzaj === "android" ? ["android", "iphone"] : ["iphone", "android"];
}

export const PRZYCISK_DODAJ = "Zainstaluj Gryfa na telefonie";

export const INSTRUKCJE = Object.freeze({
  iphone: Object.freeze({
    tytul: "iPhone (Safari)",
    kroki: Object.freeze([
      "Stuknij „Udostępnij” (kwadrat ze strzałką w górę). W iOS 26 najpierw stuknij trzy kropki obok paska adresu.",
      "Wybierz „Do ekranu początkowego”.",
      "Stuknij „Dodaj”.",
    ]),
  }),
  android: Object.freeze({
    tytul: "Android (Chrome)",
    kroki: Object.freeze([
      "Stuknij menu z trzema kropkami w rogu ekranu.",
      "Wybierz „Dodaj do ekranu głównego” albo „Zainstaluj aplikację”.",
      "Potwierdź.",
    ]),
  }),
});
