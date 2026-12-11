// Ekran Start (jeden ekran): powitanie z Gryfkiem, cel dnia z serią i rangą, „Dalej w Akademii”,
// szybka runda albo powtórka dnia i duże przyciski do wszystkich części aplikacji.

import { el, zastap } from "../dom.js";
import * as postep from "../postep.js";
import { ikona } from "../ikony.js";
import { rysujGryfka } from "../maskotka.js";
import { przyciskKafel, pasekPostepu, rozeta } from "../ui.js";
import { zbudujDodaj } from "../telefon.js";
import { postepDnia, ranga, seriaAktualna, doPowtorki } from "../postep-rdzen.js";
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
  const element = el("section", { class: "ekran ekran-wyboru", id: "ekran-start", hidden: true });
  document.getElementById("tresc").append(element);

  function zbuduj() {
    const p = postep.profil();
    const dzis = postep.dzis();
    const dzien = postepDnia(p, dzis);
    const seria = seriaAktualna(p, dzis);
    const r = ranga(p.punkty);
    const trudnosc = p.ustawienia.trudnosc;
    const zalegle = dane ? dopasujDoPoziomu(doPowtorki(p, dzis, 200), trudnosc, dane).slice(0, 10).length : 0;
    const nastroj = dzien.gotowe ? "swieto" : dzien.punkty > 0 ? "radosc" : "zacheta";
    const imie = p.imie ? `, ${p.imie}` : "";
    const zdanie = dzien.gotowe
      ? "Cel dnia zdobyty. Każda runda to punkty ekstra."
      : dzien.punkty > 0
        ? `Do celu dnia brakuje ${punktow(dzien.cel - dzien.punkty)}.`
        : "Co dziś ćwiczymy? Wybierz poniżej.";

    const powitanie = el(
      "div",
      { class: "powitanie" },
      rysujGryfka({ nastroj, rozmiar: 60 }),
      el("div", { class: "teksty" }, el("h1", {}, `${powitanieDnia(new Date().getHours())}${imie}!`), el("p", {}, zdanie))
    );

    const pasekDnia = el(
      "a",
      { class: "panel pasek-dnia", href: "#postepy", "aria-label": `Cel dnia: ${dzien.punkty} z ${dzien.cel} punktów. Seria: ${seria} ${slowoDni(seria)}. Ranga: ${r.nazwa}. Zobacz postępy.` },
      rozeta(dzien.procent, dzien.punkty, `z ${dzien.cel}`),
      el(
        "span",
        { class: "teksty", "aria-hidden": "true" },
        el("span", { class: "rzad-chipow" }, el("strong", {}, "Cel dnia"), el("span", { class: `chip chip-seria${seria === 0 ? " wygasla" : ""}` }, ikona("plomien"), `${seria} ${slowoDni(seria)}`)),
        el("span", { class: "ranga-linia" }, el("span", {}, r.nazwa), el("span", { class: "cichy-tekst" }, r.nastepna ? `${punktow(r.doNastepnej)} do: ${r.nastepna.nazwa}` : "najwyższa ranga")),
        pasekPostepu(r.procent, "Postęp do następnej rangi")
      )
    );

    const szybka = dane
      ? przyciskKafel({
          tytul: zalegle > 0 ? "Powtórka dnia" : "Szybka runda",
          opis: zalegle > 0 ? `${zalegle} ${slowoRzecz(zalegle)} do odświeżenia` : "10 pytań ze wszystkiego",
          nazwaIkony: zalegle > 0 ? "powtorka" : "graj",
          href: "#cwicz/powtorka",
          glowny: true,
          znaczek: zalegle > 0 ? String(zalegle) : null,
        })
      : null;

    const siatka = el(
      "nav",
      { class: "siatka-wyboru", "aria-label": "Co chcesz robić" },
      przyciskKafel({ tytul: "Quizy", opis: "nuty, gryf, słuch", nazwaIkony: "pieciolinia", href: "#cwicz/quizy", odcien: "nuty" }),
      przyciskKafel({ tytul: "Gry na czas", opis: "Blitz, w locie, pojedynek", nazwaIkony: "piorun", href: "#cwicz/gry", odcien: "gra" }),
      przyciskKafel({ tytul: "Z gitarą", opis: "aplikacja słucha", nazwaIkony: "mikrofon", href: "#cwicz/gitara", odcien: "graj" }),
      przyciskKafel({ tytul: "Poznaj gryf", opis: "dotknij i posłuchaj", nazwaIkony: "gryf", href: "#poznaj", odcien: "poznaj" }),
      przyciskKafel({ tytul: "Stroik", opis: "nastrój gitarę", nazwaIkony: "stroik", href: "#stroik", odcien: "narzedzie" }),
      przyciskKafel({ tytul: "Metronom", opis: "równe tempo", nazwaIkony: "metronom", href: "#metronom", odcien: "narzedzie" })
    );

    const ostrzezenie = postep.trwaly()
      ? null
      : el("p", { class: "ostrzezenie" }, "Ta przeglądarka nie zapisze postępów (np. tryb prywatny).");

    zastap(element, ostrzezenie, powitanie, pasekDnia, dane ? panelDalej({ naStart: true }) : null, szybka, siatka, zbudujDodaj());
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
