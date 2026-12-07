// Telefon: rejestracja service workera i przycisk „Dodaj do ekranu telefonu”. Nic nie robi przy imporcie.

import { el } from "./dom.js";
import {
  INSTRUKCJE,
  PRZYCISK_DODAJ,
  czyPokazacDodaj,
  czyRejestrowacSw,
  kolejnoscInstrukcji,
  rodzajTelefonu,
} from "./telefon-rdzen.js";

export function zarejestrujSw() {
  if (!("serviceWorker" in navigator)) return;
  if (!czyRejestrowacSw(location.hostname)) return;
  const rejestruj = () => {
    try {
      navigator.serviceWorker.register("sw.js").catch(() => {});
    } catch {
      // brak rejestracji nie psuje aplikacji
    }
  };
  if (document.readyState === "complete") rejestruj();
  else window.addEventListener("load", rejestruj);
}

function wAplikacji() {
  const standalone = typeof matchMedia === "function" && matchMedia("(display-mode: standalone)").matches;
  return standalone || navigator.standalone === true;
}

// Zwraca blok z przyciskiem i instrukcją albo null, gdy nie ma go pokazywać.
export function zbudujDodaj() {
  const rodzaj = rodzajTelefonu(navigator.userAgent);
  if (!czyPokazacDodaj({ rodzaj, wAplikacji: wAplikacji() })) return null;

  const instrukcja = el(
    "div",
    { class: "instrukcja-dodaj", id: "instrukcja-dodaj", hidden: true },
    kolejnoscInstrukcji(rodzaj).map((nazwa) => {
      const wpis = INSTRUKCJE[nazwa];
      return el("section", { class: "instrukcja-telefonu" }, el("h3", {}, wpis.tytul), el("ol", {}, wpis.kroki.map((k) => el("li", {}, k))));
    })
  );
  const przycisk = el(
    "button",
    { type: "button", class: "dodaj-do-ekranu", "aria-expanded": "false", "aria-controls": "instrukcja-dodaj" },
    PRZYCISK_DODAJ
  );
  przycisk.addEventListener("click", () => {
    instrukcja.hidden = !instrukcja.hidden;
    przycisk.setAttribute("aria-expanded", instrukcja.hidden ? "false" : "true");
  });
  return el("div", { class: "karta dodaj-blok" }, przycisk, instrukcja);
}
