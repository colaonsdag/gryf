// Ekran Start: powitanie z Gryfkiem, cel dnia, seria, ranga, powtórka dnia, mapa gryfu, szybkie quizy.

import { el } from "../dom.js";
import * as postep from "../postep.js";
import { ikona } from "../ikony.js";
import { rysujGryfka } from "../maskotka.js";
import { kafel, pasekPostepu, rozeta } from "../ui.js";
import { zbudujGryf } from "../gryf.js";
import { zbudujDodaj } from "../telefon.js";
import { QUIZY } from "../quizy.js";
import { opanowanie, postepDnia, ranga, seriaAktualna, doPowtorki } from "../postep-rdzen.js";
import { dopasujDoPoziomu } from "../quiz-rdzen.js";
import { punktow } from "../odmiana.js";
import { panelDalej } from "./akademia.js";

function powitanieDnia(godzina) {
  if (godzina < 5) return "Dobry wieczór";
  if (godzina < 12) return "Dzień dobry";
  if (godzina < 18) return "Cześć";
  return "Dobry wieczór";
}

// 1 rzecz, 2 rzeczy, 5 rzeczy: dopełniacz liczby mnogiej brzmi tak samo.
const slowoRzecz = (n) => (n === 1 ? "rzecz" : "rzeczy");

export function slowoDni(n) {
  return n === 1 ? "dzień" : "dni";
}

export function ekranStart(dane) {
  const element = el("section", { class: "ekran", id: "ekran-start", hidden: true });
  document.getElementById("tresc").append(element);

  function zbuduj() {
    const p = postep.profil();
    const dzis = postep.dzis();
    const dzien = postepDnia(p, dzis);
    const seria = seriaAktualna(p, dzis);
    const r = ranga(p.punkty);
    const zalegle = dane ? dopasujDoPoziomu(doPowtorki(p, dzis, 200), p.ustawienia.trudnosc, dane).slice(0, 10).length : 0;
    const nastroj = dzien.gotowe ? "swieto" : dzien.punkty > 0 ? "radosc" : "zacheta";
    const imie = p.imie ? `, ${p.imie}` : "";
    const zdanie = dzien.gotowe
      ? "Cel dnia zdobyty. Każda kolejna runda to punkty ekstra."
      : dzien.punkty > 0
        ? `Do celu dnia brakuje ${punktow(dzien.cel - dzien.punkty)}.`
        : "Krótka runda na rozgrzewkę? Dziesięć pytań i gotowe.";

    const powitanie = el(
      "div",
      { class: "powitanie" },
      rysujGryfka({ nastroj, rozmiar: 104 }),
      el("h1", {}, `${powitanieDnia(new Date().getHours())}${imie}!`),
      el("p", {}, zdanie)
    );

    const cel = el(
      "div",
      { class: "panel cel-dnia" },
      rozeta(dzien.procent, dzien.punkty, `z ${dzien.cel}`),
      el(
        "div",
        { class: "teksty" },
        el("h2", {}, "Cel dnia"),
        el("p", { class: "cichy-tekst" }, dzien.gotowe ? "Zrobione na dziś." : `${dzien.cel} punktów dziennie`),
        el(
          "div",
          { class: "rzad" },
          el("span", { class: `chip chip-seria${seria === 0 ? " wygasla" : ""}` }, ikona("plomien"), `${seria} ${slowoDni(seria)}`),
          el("a", { href: "#cwicz", class: "przycisk-a przycisk-glowny" }, ikona("graj"), "Ćwicz")
        )
      )
    );

    const rangaPanel = el(
      "div",
      { class: "panel ranga-blok" },
      el("div", { class: "panel-naglowek" }, el("h2", {}, "Ranga"), el("span", { class: "chip chip-punkty liczby" }, ikona("gwiazda"), String(p.punkty))),
      el("span", { class: "ranga-nazwa" }, r.nazwa),
      pasekPostepu(r.procent, "Postęp do następnej rangi"),
      el("span", { class: "ranga-opis" }, r.nastepna ? `Jeszcze ${punktow(r.doNastepnej)} do rangi ${r.nastepna.nazwa}` : "Najwyższa ranga. Mistrzostwo!")
    );

    const powtorka = el(
      "div",
      { class: "powtorka-dnia" },
      el(
        "div",
        {},
        el("h2", {}, zalegle > 0 ? "Powtórka dnia" : "Szybka runda"),
        el("p", {}, zalegle > 0 ? `${zalegle} ${slowoRzecz(zalegle)} do odświeżenia w pamięci. Powtórki w odstępach to najszybsza droga do zapamiętania.` : "Mieszanka wszystkich quizów na Twoim poziomie.")
      ),
      el("a", { href: "#cwicz/powtorka", class: "przycisk-a przycisk-glowny" }, ikona("graj"), "Zacznij")
    );

    // Bez danych o dźwiękach (nieudane pobranie) Start działa, tylko bez mapy.
    const ramkaMapy = el("div", { class: "gryf-ramka mapa" });
    if (dane) {
      const gryf = zbudujGryf(ramkaMapy, dane, { etykieta: "Mapa opanowania gryfu" });
      gryf.pokazMape((m) => {
        const s = p.umiejetnosci[`miejsce:${m.struna}-${m.prog}`];
        return s ? opanowanie(s) : null;
      });
    }
    const mapa = !dane ? null : el(
      "div",
      { class: "panel" },
      el("div", { class: "panel-naglowek" }, el("h2", {}, "Twój gryf"), el("a", { href: "#postepy", class: "cichy-tekst" }, "Wszystkie postępy")),
      el("p", { class: "cichy-tekst" }, "Kolorowe pola to miejsca, które już ćwiczysz. Zielone są opanowane."),
      ramkaMapy
    );

    const quizy = el(
      "div",
      { class: "sekcja" },
      el("h2", {}, "Szybki start"),
      el(
        "div",
        { class: "siatka-kafli" },
        QUIZY.map((q) => kafel({ tytul: q.tytul, opis: q.opis, nazwaIkony: q.ikona, href: `#cwicz/quiz/${q.rodzaj}/${p.ustawienia.trudnosc}`, odcien: q.odcien }))
      )
    );

    const ostrzezenie = postep.trwaly()
      ? null
      : el("p", { class: "ostrzezenie" }, "Ta przeglądarka nie pozwala zapisać postępów (np. w trybie prywatnym). Punkty znikną po zamknięciu strony.");
    const dodaj = zbudujDodaj();

    element.replaceChildren(
      ...[ostrzezenie, powitanie, dane ? panelDalej({ naStart: true }) : null, el("div", { class: "siatka-startu" }, cel, rangaPanel), powtorka, quizy, mapa, dodaj].filter(Boolean)
    );
  }

  return {
    id: "start",
    tytul: "Start",
    element,
    wejdz() {
      zbuduj();
    },
    wyjdz() {},
  };
}
