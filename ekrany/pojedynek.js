// Pojedynek: dwie osoby na jednym urządzeniu, na zmianę po 5 pytań. Punkty do profilu dostaje tylko gracz 1
// (właściciel profilu); gracz 2 gra jako gość i nic o nim nie jest zapisywane. Nic nie robi przy imporcie.

import { el } from "../dom.js";
import * as audio from "../audio.js";
import * as postep from "../postep.js";
import { ikona } from "../ikony.js";
import { rysujGryfka } from "../maskotka.js";
import { dzwiekUI } from "../dzwieki-ui.js";
import { konfetti, wstrzymajNagrody, wyborTrudnosci } from "../ui.js";
import { POZIOMY, sprawdzTrudnosc } from "../trudnosc-rdzen.js";
import { kluczUmiejetnosci, limitCzasu, odlicz } from "../quiz-rdzen.js";
import { nowyPojedynek, ktoTeraz, odpowiedzPojedynek, koniecPojedynku, zwyciezca, punktyPojedynku } from "../gry-rdzen.js";
import { pierscienCzasu } from "../quizy.js";
import { zbudujPlansze, strumienPytan, kolorySesji } from "./szybkie-pytanie.js";

const POKAZ_WYNIKU_MS = 1300;

function tablica(stan) {
  return el(
    "div",
    { class: "tablica-pojedynku", role: "group", "aria-label": "Wynik pojedynku" },
    stan.gracze.map((g, i) =>
      el(
        "div",
        { class: `gracz gracz-${i + 1}${!koniecPojedynku(stan) && ktoTeraz(stan) === i ? " teraz" : ""}` },
        el("span", { class: "imie" }, g.imie),
        el("strong", { class: "liczby" }, String(g.punkty))
      )
    )
  );
}

// opcje: {trudnosc, naZamkniecie()}
export function uruchomPojedynek(kontener, dane, opcje) {
  let trudnosc = sprawdzTrudnosc(opcje.trudnosc);
  let imiona = [postep.profil().imie || "", "Gość"];
  let stan = null;
  let nastepne = null;
  let odliczanie = null;
  let czekanie = null;

  function zatrzymaj() {
    clearInterval(odliczanie);
    clearTimeout(czekanie);
    odliczanie = czekanie = null;
  }

  function pokazWstep() {
    zatrzymaj();
    const pola = imiona.map((imie, i) =>
      el("input", { type: "text", id: `gracz-${i + 1}`, maxlength: 20, value: imie, autocomplete: "off", placeholder: `Gracz ${i + 1}` })
    );
    kontener.className = "quiz pojedynek";
    kontener.replaceChildren(
      el(
        "section",
        { class: "podsumowanie wstep-gry", "aria-labelledby": "pojedynek-tytul" },
        el("span", { class: "znak-gry" }, ikona("tarcza")),
        el("h2", { id: "pojedynek-tytul" }, "Pojedynek"),
        el("p", {}, "Dwie osoby, jeden telefon. Gracie na zmianę, każdy dostaje 5 nut. Za dobrą odpowiedź 10 punktów i do 10 za szybkość."),
        el(
          "div",
          { class: "pola-graczy" },
          el("label", { class: "pole-opis", for: "gracz-1" }, "Gracz 1 (zbiera punkty do profilu)"),
          pola[0],
          el("label", { class: "pole-opis", for: "gracz-2" }, "Gracz 2 (gość, bez zapisu)"),
          pola[1]
        ),
        wyborTrudnosci(trudnosc, (t) => (trudnosc = t)),
        el(
          "div",
          { class: "rzad" },
          el(
            "button",
            {
              type: "button",
              class: "glowny duzy",
              onclick: () => {
                imiona = pola.map((p) => p.value);
                start();
              },
            },
            ikona("tarcza"),
            "Do boju"
          ),
          el("button", { type: "button", class: "duzy", onclick: zamknij }, "Wróć")
        )
      )
    );
  }

  function start() {
    document.body.classList.add("w-rundzie");
    wstrzymajNagrody(true);
    stan = nowyPojedynek(imiona);
    nastepne = strumienPytan(trudnosc, dane);
    pokazZmiane();
  }

  // Ekran przekazania telefonu: kto teraz gra.
  function pokazZmiane() {
    zatrzymaj();
    const g = stan.gracze[ktoTeraz(stan)];
    const nr = Math.floor(stan.tura / 2) + 1;
    kontener.className = `quiz pojedynek zmiana gracz-${ktoTeraz(stan) + 1}`;
    kontener.replaceChildren(
      el(
        "div",
        { class: "quiz-gora" },
        el("button", { type: "button", class: "ikonowy cichy", "aria-label": "Zakończ pojedynek", onclick: zamknij }, ikona("zamknij")),
        tablica(stan),
        el("span")
      ),
      el(
        "section",
        { class: "przekazanie", "aria-labelledby": "kolej" },
        el("p", { class: "cichy-tekst" }, `Nuta ${nr} z ${stan.rundy}`),
        el("h2", { id: "kolej" }, `Kolej: ${g.imie}`),
        el("p", {}, "Weź telefon i naciśnij, gdy wszystko widać."),
        el("button", { type: "button", class: "glowny duzy", onclick: pokazPytanie }, ikona("graj"), "Gram")
      )
    );
    kontener.querySelector("button.glowny").focus({ preventScroll: true });
  }

  function pokazPytanie() {
    zatrzymaj();
    const ktory = ktoTeraz(stan);
    const p = nastepne();
    const limitMs = limitCzasu(trudnosc) * 1000;
    const czas = pierscienCzasu();
    let zostalo = limitMs;
    let odpowiedziano = false;
    const t0 = performance.now();
    const informacja = el("div", { class: "informacja", role: "status", "aria-live": "polite" }, el("div", { class: "teksty" }, el("strong", {}, stan.gracze[ktory].imie), el("span", {}, `${POZIOMY[trudnosc].nazwa} poziom, ${limitCzasu(trudnosc)} s`)));
    const plansza = zbudujPlansze(dane, {
      trudnosc,
      kolory: kolorySesji(trudnosc),
      naOdpowiedz: (klasa, dobrze) => odpowiedz(klasa, dobrze),
    });

    function odpowiedz(klasa, dobrze) {
      if (odpowiedziano) return;
      odpowiedziano = true;
      zatrzymaj();
      const czasMs = Math.min(limitMs, performance.now() - t0);
      const nazwa = plansza.pokazWynik(p, klasa);
      const zdobyte = punktyPojedynku({ dobrze, czasMs });
      stan = odpowiedzPojedynek(stan, { dobrze, czasMs });
      // Do profilu trafiają tylko odpowiedzi gracza 1.
      if (ktory === 0) postep.zglosOdpowiedz({ umiejetnosc: kluczUmiejetnosci(p, dane), dobrze, czasMs, trudnosc, seria: 0, zrodlo: "pojedynek" });
      dzwiekUI(dobrze ? "dobrze" : "zle");
      informacja.className = `informacja ${dobrze ? "dobrze" : "zle"}`;
      informacja.replaceChildren(
        rysujGryfka({ nastroj: dobrze ? "radosc" : "zacheta", rozmiar: 56 }),
        el("div", { class: "teksty" }, el("strong", {}, dobrze ? `+${zdobyte}` : klasa === null ? "Czas minął" : "Pudło"), el("span", {}, `To było ${nazwa}`))
      );
      kontener.querySelector(".tablica-pojedynku").replaceWith(tablica(stan));
      czekanie = setTimeout(() => (koniecPojedynku(stan) ? pokazKoniec() : pokazZmiane()), POKAZ_WYNIKU_MS);
    }

    kontener.className = `quiz pojedynek gracz-${ktory + 1}`;
    kontener.replaceChildren(
      el(
        "div",
        { class: "quiz-gora" },
        el("button", { type: "button", class: "ikonowy cichy", "aria-label": "Zakończ pojedynek", onclick: zamknij }, ikona("zamknij")),
        tablica(stan),
        czas.element
      ),
      plansza.element,
      informacja
    );
    plansza.pokaz(p);
    czas.ustaw(zostalo, limitMs);
    let ostatnio = performance.now();
    odliczanie = setInterval(() => {
      const teraz = performance.now();
      zostalo = odlicz(zostalo, teraz - ostatnio, !document.hidden && kontener.isConnected);
      ostatnio = teraz;
      czas.ustaw(zostalo, limitMs);
      if (zostalo === 0) odpowiedz(null, false);
    }, 100);
  }

  function pokazKoniec() {
    zatrzymaj();
    audio.ucisz();
    const w = zwyciezca(stan);
    const naglowek = w === null ? "Remis!" : `Wygrywa ${stan.gracze[w].imie}!`;
    kontener.className = "quiz pojedynek";
    kontener.replaceChildren(
      el(
        "section",
        { class: "podsumowanie", "aria-labelledby": "pojedynek-koniec" },
        rysujGryfka({ nastroj: "swieto", rozmiar: 132 }),
        el("h2", { id: "pojedynek-koniec" }, naglowek),
        el(
          "div",
          { class: "statystyki" },
          stan.gracze.map((g, i) =>
            el(
              "div",
              { class: `statystyka gracz-${i + 1}${w === i ? " zwyciezca" : ""}` },
              el("strong", {}, String(g.punkty)),
              el("span", {}, `${g.imie}: ${g.dobre}/${stan.rundy} dobrze`)
            )
          )
        ),
        el(
          "div",
          { class: "rzad" },
          el("button", { type: "button", class: "glowny duzy", onclick: start }, ikona("powtorka"), "Rewanż"),
          el("button", { type: "button", class: "duzy", onclick: zamknij }, "Gotowe")
        )
      )
    );
    konfetti();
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
