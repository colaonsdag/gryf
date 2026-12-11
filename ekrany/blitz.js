// Blitz: 60 sekund, ile nut zdążysz nazwać. Zła odpowiedź zabiera 2 sekundy. Nic nie robi przy imporcie.

import { el } from "../dom.js";
import * as audio from "../audio.js";
import * as postep from "../postep.js";
import { ikona } from "../ikony.js";
import { rysujGryfka } from "../maskotka.js";
import { dzwiekUI } from "../dzwieki-ui.js";
import { plusPunkty, konfetti, wstrzymajNagrody, ruchOgraniczony } from "../ui.js";
import { POZIOMY } from "../trudnosc-rdzen.js";
import { kluczUmiejetnosci } from "../quiz-rdzen.js";
import { CZAS_BLITZU_MS, KARA_MS, nowyBlitz, krokBlitz, wynikBlitz, pozostalo } from "../gry-rdzen.js";
import { odmiana } from "../odmiana.js";
import { zbudujPlansze, strumienPytan, kolorySesji } from "./szybkie-pytanie.js";

const PRZERWA_DOBRZE_MS = 220;
const PRZERWA_ZLE_MS = 750;

export const idRekorduBlitz = (trudnosc) => `blitz.${trudnosc}`;

// Zegar gry, który stoi, gdy karta jest ukryta: przerwa w nauce nie zjada czasu.
function zegarGry() {
  let czas = 0;
  let ostatnio = performance.now();
  return () => {
    const teraz = performance.now();
    if (!document.hidden) czas += Math.min(teraz - ostatnio, 250);
    ostatnio = teraz;
    return czas;
  };
}

// opcje: {trudnosc, naZamkniecie()}
export function uruchomBlitz(kontener, dane, opcje) {
  const trudnosc = opcje.trudnosc;
  const kolory = kolorySesji(trudnosc);
  let stan = null;
  let zegar = null;
  let petla = null;
  let odliczanie = null;
  let czekanie = null;

  function zatrzymaj() {
    clearInterval(petla);
    clearTimeout(odliczanie);
    clearTimeout(czekanie);
    petla = odliczanie = czekanie = null;
  }

  function pokazWstep() {
    zatrzymaj();
    const r = postep.profil().rekordy[idRekorduBlitz(trudnosc)];
    kontener.className = "quiz blitz";
    kontener.replaceChildren(
      el(
        "section",
        { class: "podsumowanie wstep-gry", "aria-labelledby": "blitz-tytul" },
        el("span", { class: "znak-gry" }, ikona("piorun")),
        el("h2", { id: "blitz-tytul" }, "Blitz: 60 sekund"),
        el("p", {}, "Ile nut nazwiesz w minutę? Nuty pojawiają się na pięciolinii albo na gryfie, jedna po drugiej."),
        el("p", {}, `Zła odpowiedź zabiera ${KARA_MS / 1000} sekundy. Poziom ${POZIOMY[trudnosc].nazwa}, punkty ×${POZIOMY[trudnosc].mnoznik}.`),
        r ? el("p", { class: "rekord" }, `Twój rekord na tym poziomie: ${r.wynik} ${odmiana(r.wynik, "nuta", "nuty", "nut")}`) : null,
        el(
          "div",
          { class: "rzad" },
          el("button", { type: "button", class: "glowny duzy", onclick: odliczaj }, ikona("piorun"), "Start"),
          el("button", { type: "button", class: "duzy", onclick: zamknij }, "Wróć")
        )
      )
    );
    kontener.querySelector("button.glowny").focus({ preventScroll: true });
  }

  // 3, 2, 1 i start.
  function odliczaj() {
    document.body.classList.add("w-rundzie");
    wstrzymajNagrody(true);
    let n = 3;
    const liczba = el("p", { class: "odliczanie-start", "aria-live": "assertive" });
    kontener.className = "quiz blitz";
    kontener.replaceChildren(el("div", { class: "ekran-odliczania" }, rysujGryfka({ nastroj: "zacheta", rozmiar: 110 }), liczba));
    const krok = () => {
      if (n === 0) return graj();
      liczba.textContent = String(n);
      liczba.classList.remove("puls");
      void liczba.offsetWidth;
      if (!ruchOgraniczony()) liczba.classList.add("puls");
      dzwiekUI("seria");
      n -= 1;
      odliczanie = setTimeout(krok, 700);
    };
    krok();
  }

  function graj() {
    const nastepne = strumienPytan(trudnosc, dane);
    zegar = zegarGry();
    stan = nowyBlitz(trudnosc, zegar());
    let punkty = 0;
    let pytanie = null;
    let t0 = 0;

    const pasekCzasu = el("span");
    const sekundy = el("span", { class: "blitz-sekundy liczby", role: "timer", "aria-label": "Pozostały czas" });
    const wynik = el("span", { class: "chip chip-punkty liczby" }, ikona("ptaszek"), "0");
    const kara = el("span", { class: "blitz-kara", "aria-hidden": "true" });
    const gora = el(
      "div",
      { class: "quiz-gora" },
      el("button", { type: "button", class: "ikonowy cichy", "aria-label": "Zakończ Blitz", onclick: zamknij }, ikona("zamknij")),
      el("div", { class: "blitz-czas" }, el("div", { class: "blitz-pasek" }, pasekCzasu), sekundy, kara),
      el("div", { class: "licznik-quizu" }, wynik)
    );
    const plansza = zbudujPlansze(dane, {
      trudnosc,
      kolory,
      naOdpowiedz(klasa, dobrze, przycisk) {
        const tMs = zegar();
        plansza.zablokuj();
        stan = krokBlitz(stan, { dobrze, tMs });
        const zdobyte = postep.zglosOdpowiedz({ umiejetnosc: kluczUmiejetnosci(pytanie, dane), dobrze, czasMs: performance.now() - t0, trudnosc, seria: stan.seria, zrodlo: "blitz" });
        punkty += zdobyte;
        wynik.lastChild.textContent = String(stan.wynik);
        plansza.pokazWynik(pytanie, klasa);
        if (dobrze) {
          dzwiekUI(stan.seria > 0 && stan.seria % 10 === 0 ? "seria" : "dobrze");
          plusPunkty(zdobyte, przycisk);
        } else {
          dzwiekUI("zle");
          kara.textContent = `−${KARA_MS / 1000} s`;
          kara.classList.remove("widoczna");
          void kara.offsetWidth;
          kara.classList.add("widoczna");
        }
        odswiezCzas();
        if (stan.skonczony) return koniec(punkty);
        czekanie = setTimeout(kolejne, dobrze ? PRZERWA_DOBRZE_MS : PRZERWA_ZLE_MS);
      },
    });

    function kolejne() {
      pytanie = nastepne();
      plansza.pokaz(pytanie);
      t0 = performance.now();
    }

    function odswiezCzas() {
      const zostalo = pozostalo(stan, zegar());
      pasekCzasu.style.transform = `scaleX(${zostalo / CZAS_BLITZU_MS})`;
      sekundy.textContent = String(Math.ceil(zostalo / 1000));
      kontener.classList.toggle("koncowka", zostalo <= 10000);
      return zostalo;
    }

    kontener.className = "quiz blitz";
    kontener.dataset.kolory = kolory;
    kontener.replaceChildren(gora, plansza.element);
    kolejne();
    odswiezCzas();
    petla = setInterval(() => {
      if (odswiezCzas() === 0) {
        stan = krokBlitz(stan, { dobrze: false, tMs: zegar() });
        koniec(punkty);
      }
    }, 100);
  }

  function koniec(punkty) {
    zatrzymaj();
    audio.ucisz();
    const w = wynikBlitz(stan);
    const { premia, nagrody } = postep.zglosUkonczenie({ rodzaj: "gra", id: idRekorduBlitz(trudnosc), trudnosc, wynik: w.wynik, maks: w.wynik + w.bledy, czas: CZAS_BLITZU_MS / 1000, punkty });
    const rekord = nagrody.some((n) => n.rodzaj === "rekord" && !n.pierwszy);
    kontener.className = "quiz blitz";
    kontener.replaceChildren(
      el(
        "section",
        { class: "podsumowanie", "aria-labelledby": "blitz-koniec" },
        rysujGryfka({ nastroj: rekord ? "swieto" : w.wynik >= 10 ? "radosc" : "zacheta", rozmiar: 132 }),
        el("h2", { id: "blitz-koniec" }, rekord ? "Nowy rekord!" : "Koniec czasu!"),
        el("p", { class: "wynik-duzy" }, String(w.wynik)),
        el("p", {}, `${odmiana(w.wynik, "nuta nazwana", "nuty nazwane", "nut nazwanych")} w minutę`),
        el(
          "div",
          { class: "statystyki" },
          el("div", { class: "statystyka" }, el("strong", {}, `${w.celnosc}%`), el("span", {}, "celność")),
          el("div", { class: "statystyka" }, el("strong", {}, String(w.najdluzszaSeria)), el("span", {}, "najdłuższa seria")),
          el("div", { class: "statystyka" }, el("strong", {}, `+${punkty + premia}`), el("span", {}, odmiana(punkty + premia, "punkt", "punkty", "punktów")))
        ),
        el(
          "div",
          { class: "rzad" },
          el("button", { type: "button", class: "glowny duzy", onclick: odliczaj }, ikona("powtorka"), "Jeszcze raz"),
          el("button", { type: "button", class: "duzy", onclick: zamknij }, "Gotowe")
        )
      )
    );
    if (rekord) konfetti();
    kontener.querySelector("button").focus({ preventScroll: true });
    document.body.classList.remove("w-rundzie");
    wstrzymajNagrody(false);
  }

  function zamknij() {
    zakoncz();
    opcje.naZamkniecie();
  }

  function zakoncz() {
    zatrzymaj();
    audio.ucisz();
    document.body.classList.remove("w-rundzie");
    wstrzymajNagrody(false);
  }

  pokazWstep();
  return { zakoncz };
}
