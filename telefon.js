// Telefon: rejestracja service workera i przycisk „Zainstaluj Gryfa na telefonie”. Nic nie robi przy imporcie.

import { el } from "./dom.js";
import { ikona } from "./ikony.js";
import { okno } from "./ui.js";
import {
  ADRES_APK,
  ADRES_WERSJI,
  czyPokazacAktualizacje,
  skrotZSw,
  INSTRUKCJE,
  czyAplikacjaAndroid,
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
  return standalone || navigator.standalone === true || czyAplikacjaAndroid(navigator.userAgent);
}

// Mały przycisk na ekranie Start; instrukcja otwiera się w oknie, żeby nie wydłużać ekranu.
// Na Androidzie pierwsza propozycja to aplikacja (plik .apk), na iPhonie ikona na ekranie początkowym.
export function zbudujDodaj() {
  const rodzaj = rodzajTelefonu(navigator.userAgent);
  if (!czyPokazacDodaj({ rodzaj, wAplikacji: wAplikacji() })) return null;
  const pokaz = () => {
    const tresc = [];
    if (rodzaj === "android") {
      tresc.push(
        el("p", {}, "Pobierz Gryfa jako aplikację. Działa bez internetu i bez przeglądarki."),
        el("a", { class: "przycisk-a przycisk-glowny duzy", href: ADRES_APK, download: "gryf.apk" }, ikona("pobierz"), "Pobierz aplikację na Androida"),
        el("p", { class: "cichy-tekst" }, "Po pobraniu otwórz plik i stuknij „Zainstaluj”. Telefon może zapytać o zgodę na instalację z tego źródła: zezwól raz."),
        el("details", {}, el("summary", {}, "Albo dodaj skrót ze strony"), el("ol", {}, INSTRUKCJE.android.kroki.map((k) => el("li", {}, k))))
      );
    } else {
      for (const nazwa of kolejnoscInstrukcji(rodzaj)) {
        const wpis = INSTRUKCJE[nazwa];
        tresc.push(el("section", { class: "instrukcja-telefonu" }, el("h3", {}, wpis.tytul), el("ol", {}, wpis.kroki.map((k) => el("li", {}, k)))));
      }
    }
    okno({ tytul: PRZYCISK_DODAJ, tresc, przyciski: [{ tekst: "Zamknij", wartosc: true, glowny: rodzaj !== "android" }] });
  };
  return el("button", { type: "button", class: "dodaj-do-ekranu cichy", onclick: pokaz }, ikona("pobierz"), PRZYCISK_DODAJ);
}

const KLUCZ_ODLOZONEJ = "gryf-aktualizacja-odlozona";

async function pobierzSkrot(adres) {
  try {
    const odp = await fetch(adres, { cache: "no-store" });
    return odp.ok ? skrotZSw(await odp.text()) : null;
  } catch {
    return null; // bez internetu po prostu nie sprawdzamy
  }
}

function czytajOdlozona() {
  try {
    return localStorage.getItem(KLUCZ_ODLOZONEJ);
  } catch {
    return null;
  }
}

// Tylko w aplikacji na Androida: aplikacja nie aktualizuje się sama, więc raz na uruchomienie
// porównuje swoją wersję z wersją strony i proponuje pobranie nowego pliku.
export async function sprawdzAktualizacje() {
  if (!czyAplikacjaAndroid(navigator.userAgent) || !navigator.onLine) return;
  const [lokalny, zdalny] = await Promise.all([pobierzSkrot("sw.js"), pobierzSkrot(ADRES_WERSJI)]);
  if (!czyPokazacAktualizacje({ lokalny, zdalny, odlozony: czytajOdlozona() })) return;
  if (document.querySelector("dialog[open]")) return; // nie przerywamy innego okna; zapytamy przy następnym uruchomieniu
  const pobierz = await okno({
    tytul: "Jest nowa wersja Gryfa",
    tresc: [el("p", {}, "Pobierz plik i zainstaluj go na obecnej aplikacji. Punkty i postępy zostaną.")],
    przyciski: [
      { tekst: "Później", wartosc: false },
      { tekst: "Pobierz", wartosc: true, glowny: true },
    ],
  });
  if (pobierz) location.href = ADRES_APK;
  else {
    try {
      localStorage.setItem(KLUCZ_ODLOZONEJ, zdalny);
    } catch {
      // bez zapisu zapytamy znowu przy następnym uruchomieniu
    }
  }
}

// W aplikacji na Androida kolor ikon paska stanu idzie za motywem Gryfa (jasne ikony na ciemnej „scenie”).
export function ustawPaskiSystemu(ciemnyMotyw) {
  const paski = globalThis.Capacitor?.Plugins?.SystemBars;
  if (!paski || typeof paski.setStyle !== "function") return;
  Promise.resolve(paski.setStyle({ style: ciemnyMotyw ? "DARK" : "LIGHT" })).catch(() => {});
}
