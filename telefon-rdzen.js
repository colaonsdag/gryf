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

export function czyPokazacDodaj({ rodzaj, wAplikacji }) {
  return rodzaj !== null && rodzaj !== undefined && !wAplikacji;
}

export function kolejnoscInstrukcji(rodzaj) {
  return rodzaj === "android" ? ["android", "iphone"] : ["iphone", "android"];
}

export const PRZYCISK_DODAJ = "Dodaj do ekranu telefonu";

export const INSTRUKCJE = Object.freeze({
  iphone: Object.freeze({
    tytul: "iPhone (Safari)",
    kroki: Object.freeze(["Stuknij „Udostępnij” (kwadrat ze strzałką w górę).", "Wybierz „Do ekranu początkowego”.", "Stuknij „Dodaj”."]),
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
