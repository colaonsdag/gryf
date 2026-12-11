// Ekran „Akademia”: rozdziały z lekcjami i Bossem, odblokowywane po kolei. Trasy:
// #akademia (siatka rozdziałów), #akademia/<rozdział> (lekcje rozdziału),
// #akademia/<rozdział>/<lekcja>, #akademia/<rozdział>/boss.

import { el } from "../dom.js";
import * as postep from "../postep.js";
import { idz } from "../widok.js";
import { ikona } from "../ikony.js";
import { rysujGryfka } from "../maskotka.js";
import { naglowekEkranu, pasekPostepu } from "../ui.js";
import { ROZDZIALY } from "../akademia/index.js";
import { stanRozdzialow, coDalej, PROG_ZALICZENIA } from "../akademia-rdzen.js";
import { uruchomLekcje, uruchomBossa, rzadGwiazdek } from "./lekcja.js";


// Panel „Co dalej” wspólny dla Akademii i ekranu Start.
export function panelDalej({ naStart = false } = {}) {
  const akademia = postep.profil().akademia;
  const dalej = coDalej(ROZDZIALY, akademia);
  const poczatek = !Object.keys(akademia.lekcje || {}).length;
  if (!dalej) {
    return naStart
      ? null
      : el(
          "div",
          { class: "panel panel-dalej ukonczona" },
          rysujGryfka({ nastroj: "swieto", rozmiar: 52 }),
          el("div", { class: "teksty" }, el("h2", {}, "Cała Akademia zaliczona!"), el("p", {}, "Możesz wracać do każdej lekcji i poprawiać gwiazdki Bossów."))
        );
  }
  const r = dalej.rozdzial;
  const napis = dalej.boss ? "Zmierz się" : poczatek ? "Zacznij naukę" : naStart ? "Dalej" : "Zacznij";
  return el(
    "div",
    { class: "panel panel-dalej" },
    rysujGryfka({ nastroj: dalej.boss ? "mysli" : "zacheta", rozmiar: 52 }),
    el(
      "div",
      { class: "teksty" },
      el("p", { class: "cichy-tekst" }, naStart ? `Akademia, rozdział ${r.numer}: ${r.tytul}` : `Rozdział ${r.numer}: ${r.tytul}`),
      el("h2", {}, dalej.tytul)
    ),
    el(
      "a",
      { class: "przycisk-a przycisk-glowny", href: dalej.adres, "aria-label": `${napis}: ${dalej.tytul}` },
      ikona(dalej.boss ? "korona" : "graj"),
      el("span", { class: "napis-przycisku", "aria-hidden": "true" }, napis)
    )
  );
}

// Kafel rozdziału w siatce spisu: numer albo kłódka, tytuł, postęp lekcji, gwiazdki Bossa.
function kafelRozdzialu(r, stan) {
  const zamkniety = !stan.otwarty;
  const opis = zamkniety
    ? `Zamknięty. Otworzy się po Bossie rozdziału ${r.numer - 1}.`
    : `${stan.lekcjeZrobione} z ${stan.lekcjiRazem} lekcji${stan.zaliczony ? ", Boss pokonany" : ""}`;
  const tresc = [
    el("span", { class: "rozdzial-numer", "aria-hidden": "true" }, zamkniety ? ikona("klodka") : String(r.numer)),
    el(
      "span",
      { class: "teksty" },
      el("strong", {}, el("span", { class: "dla-czytnika" }, `Rozdział ${r.numer}: `), r.tytul),
      el("span", { class: "dla-czytnika" }, `. ${opis}`),
      zamkniety ? null : pasekPostepu((100 * stan.lekcjeZrobione) / stan.lekcjiRazem, `Rozdział ${r.numer}: zrobione lekcje`)
    ),
    stan.gwiazdki ? rzadGwiazdek(stan.gwiazdki, `Boss: ${stan.gwiazdki} z 3 gwiazdek`) : null,
  ];
  const klasa = `kafel-rozdzialu${stan.zaliczony ? " zaliczony" : ""}${zamkniety ? " zamkniety" : ""}`;
  return zamkniety
    ? el("span", { class: klasa, "data-rozdzial": r.id, role: "listitem", "aria-disabled": "true" }, tresc)
    : el("a", { class: klasa, "data-rozdzial": r.id, role: "listitem", href: `#akademia/${r.id}` }, tresc);
}

// Ekran jednego rozdziału: lekcje i Boss jako duże przyciski.
function widokRozdzialu(r, stan, akademia) {
  const lekcje = r.lekcje.map((l, i) => {
    const zrobiona = Object.hasOwn(akademia.lekcje, l.id);
    return el(
      "a",
      { class: `lekcja-pozycja${zrobiona ? " zrobiona" : ""}`, href: `#akademia/${r.id}/${l.id}` },
      el("span", { class: "znacznik", "aria-hidden": "true" }, zrobiona ? ikona("ptaszek") : String(i + 1)),
      el("span", { class: "teksty" }, el("strong", {}, l.tytul), el("span", {}, l.opis)),
      el("span", { class: "dla-czytnika" }, zrobiona ? " (zrobiona)" : "")
    );
  });
  const boss = el(
    "a",
    { class: `lekcja-pozycja boss-pozycja${stan.zaliczony ? " zrobiona" : ""}`, href: `#akademia/${r.id}/boss` },
    el("span", { class: "znacznik", "aria-hidden": "true" }, ikona("korona")),
    el(
      "span",
      { class: "teksty" },
      el("strong", {}, "Boss rozdziału"),
      el("span", {}, stan.procent === null ? `10 pytań na czas. ${PROG_ZALICZENIA}% otwiera następny rozdział.` : `Najlepszy wynik: ${stan.procent}%`)
    ),
    stan.gwiazdki ? rzadGwiazdek(stan.gwiazdki, `${stan.gwiazdki} z 3 gwiazdek`) : null
  );
  return [
    naglowekEkranu({ tytul: r.tytul, podtytul: `Rozdział ${r.numer}. ${r.opis}`, wstecz: "#akademia" }),
    el(
      "div",
      { class: "rozdzial-postep" },
      pasekPostepu((100 * stan.lekcjeZrobione) / stan.lekcjiRazem, `Rozdział ${r.numer}: zrobione lekcje`),
      el("span", {}, `${stan.lekcjeZrobione} z ${stan.lekcjiRazem} lekcji`)
    ),
    el("nav", { class: "lista-lekcji", "aria-label": `Lekcje rozdziału ${r.numer}` }, lekcje, boss),
  ];
}

export function ekranAkademia(dane) {
  const element = el("section", { class: "ekran", id: "ekran-akademia", hidden: true });
  document.getElementById("tresc").append(element);
  let biezace = null;

  function zakonczBiezace() {
    if (biezace) biezace.zakoncz();
    biezace = null;
  }

  function pokazSpis() {
    zakonczBiezace();
    const akademia = postep.profil().akademia;
    const stany = stanRozdzialow(ROZDZIALY, akademia);
    element.replaceChildren(
      naglowekEkranu({ tytul: "Akademia", podtytul: "Krok po kroku: od strun do czytania nut z kartki." }),
      panelDalej(),
      el("div", { class: "siatka-rozdzialow", role: "list", "aria-label": "Rozdziały" }, ROZDZIALY.map((r, i) => kafelRozdzialu(r, stany[i])))
    );
  }

  function pokazRozdzial(r) {
    zakonczBiezace();
    const akademia = postep.profil().akademia;
    const stan = stanRozdzialow(ROZDZIALY, akademia)[ROZDZIALY.indexOf(r)];
    element.replaceChildren(...widokRozdzialu(r, stan, akademia));
  }

  function znajdz(idRozdzialu) {
    const i = ROZDZIALY.findIndex((r) => r.id === idRozdzialu);
    if (i < 0) return null;
    const stan = stanRozdzialow(ROZDZIALY, postep.profil().akademia)[i];
    return stan.otwarty ? { r: ROZDZIALY[i], nastepny: ROZDZIALY[i + 1] || null } : null;
  }

  function pokazLekcje(r, lekcja) {
    zakonczBiezace();
    const kontener = el("div", { class: "lekcja" });
    element.replaceChildren(kontener);
    biezace = uruchomLekcje(kontener, dane, {
      rozdzial: r,
      lekcja,
      dalej: () => {
        const d = coDalej(ROZDZIALY, postep.profil().akademia);
        return d ? { href: d.adres, tekst: d.boss ? d.tytul : `Dalej: ${d.tytul}`, boss: d.boss } : null;
      },
      naZamkniecie: () => idz(`akademia/${r.id}`),
    });
  }

  function pokazBossa(r, nastepny) {
    zakonczBiezace();
    const kontener = el("div", { class: "lekcja" });
    element.replaceChildren(kontener);
    biezace = uruchomBossa(kontener, dane, {
      rozdzial: r,
      nastepny: nastepny ? { href: `#akademia/${nastepny.id}/${nastepny.lekcje[0].id}`, tekst: `Rozdział ${nastepny.numer}` } : null,
      naZamkniecie: () => idz(`akademia/${r.id}`),
    });
  }

  return {
    id: "akademia",
    tytul: "Akademia",
    element,
    wejdz(parametry) {
      if (!dane) {
        element.replaceChildren(el("p", { class: "blad" }, "Nie udało się wczytać danych. Odśwież stronę."));
        return;
      }
      const cel = parametry[0] ? znajdz(parametry[0]) : null;
      if (cel && parametry[1] === "boss") {
        this.tytul = `Boss: ${cel.r.tytul}`;
        pokazBossa(cel.r, cel.nastepny);
        return;
      }
      const lekcja = cel && cel.r.lekcje.find((l) => l.id === parametry[1]);
      if (lekcja) {
        this.tytul = lekcja.tytul;
        pokazLekcje(cel.r, lekcja);
        return;
      }
      if (cel && parametry.length === 1) {
        this.tytul = cel.r.tytul;
        pokazRozdzial(cel.r);
        return;
      }
      // Nieznany adres albo zamknięty rozdział: spis rozdziałów.
      if (parametry.length) history.replaceState(null, "", "#akademia");
      this.tytul = "Akademia";
      pokazSpis();
    },
    wyjdz() {
      zakonczBiezace();
    },
  };
}
