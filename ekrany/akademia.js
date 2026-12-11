// Ekran „Akademia”: rozdziały z lekcjami i Bossem, odblokowywane po kolei. Trasy:
// #akademia, #akademia/<rozdział>/<lekcja>, #akademia/<rozdział>/boss.

import { el } from "../dom.js";
import * as postep from "../postep.js";
import { idz } from "../widok.js";
import { ikona } from "../ikony.js";
import { rysujGryfka } from "../maskotka.js";
import { naglowekEkranu, pasekPostepu } from "../ui.js";
import { ROZDZIALY } from "../akademia/index.js";
import { stanRozdzialow, coDalej, PROG_ZALICZENIA } from "../akademia-rdzen.js";
import { uruchomLekcje, uruchomBossa, rzadGwiazdek } from "./lekcja.js";

const lekcji = (n) => (n === 1 ? "lekcja" : n >= 2 && n <= 4 ? "lekcje" : "lekcji");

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
          rysujGryfka({ nastroj: "swieto", rozmiar: 72 }),
          el("div", { class: "teksty" }, el("h2", {}, "Cała Akademia zaliczona!"), el("p", {}, "Możesz wracać do każdej lekcji i poprawiać gwiazdki Bossów."))
        );
  }
  const r = dalej.rozdzial;
  return el(
    "div",
    { class: "panel panel-dalej" },
    rysujGryfka({ nastroj: dalej.boss ? "mysli" : "zacheta", rozmiar: 72 }),
    el(
      "div",
      { class: "teksty" },
      el("p", { class: "cichy-tekst" }, naStart ? `Akademia, rozdział ${r.numer}: ${r.tytul}` : `Rozdział ${r.numer}: ${r.tytul}`),
      el("h2", {}, dalej.tytul)
    ),
    el("a", { class: "przycisk-a przycisk-glowny", href: dalej.adres }, ikona(dalej.boss ? "korona" : "graj"), dalej.boss ? "Zmierz się" : poczatek ? "Zacznij naukę" : naStart ? "Kontynuuj lekcję" : "Zacznij")
  );
}

function kartaRozdzialu(r, stan, akademia) {
  const zamkniety = !stan.otwarty;
  const naglowek = el(
    "div",
    { class: "rozdzial-naglowek" },
    el("span", { class: "rozdzial-numer", "aria-hidden": "true" }, zamkniety ? ikona("klodka") : String(r.numer)),
    el(
      "div",
      { class: "teksty" },
      el("h2", {}, el("span", { class: "dla-czytnika" }, `Rozdział ${r.numer}: `), r.tytul),
      el("p", {}, r.opis)
    ),
    stan.gwiazdki ? rzadGwiazdek(stan.gwiazdki, `Boss: ${stan.gwiazdki} z 3 gwiazdek`) : null
  );
  if (zamkniety) {
    return el(
      "li",
      { class: "rozdzial zamkniety", "data-rozdzial": r.id },
      naglowek,
      el("p", { class: "rozdzial-klodka" }, `Otworzy się po pokonaniu Bossa rozdziału ${r.numer - 1} (co najmniej ${PROG_ZALICZENIA}%).`)
    );
  }
  const lista = el(
    "ol",
    { class: "lekcje-rozdzialu" },
    r.lekcje.map((l) => {
      const zrobiona = Object.hasOwn(akademia.lekcje, l.id);
      return el(
        "li",
        {},
        el(
          "a",
          { class: `lekcja-pozycja${zrobiona ? " zrobiona" : ""}`, href: `#akademia/${r.id}/${l.id}` },
          el("span", { class: "znacznik", "aria-hidden": "true" }, zrobiona ? ikona("ptaszek") : null),
          el("span", { class: "teksty" }, el("strong", {}, l.tytul), el("span", {}, l.opis)),
          el("span", { class: "dla-czytnika" }, zrobiona ? " (zrobiona)" : "")
        )
      );
    }),
    el(
      "li",
      {},
      el(
        "a",
        { class: `lekcja-pozycja boss-pozycja${stan.zaliczony ? " zrobiona" : ""}`, href: `#akademia/${r.id}/boss` },
        el("span", { class: "znacznik", "aria-hidden": "true" }, ikona("korona")),
        el(
          "span",
          { class: "teksty" },
          el("strong", {}, "Boss rozdziału"),
          el("span", {}, stan.procent === null ? `10 pytań na czas. ${PROG_ZALICZENIA}% otwiera następny rozdział.` : `Najlepszy wynik: ${stan.procent}%`)
        )
      )
    )
  );
  return el(
    "li",
    { class: `rozdzial${stan.zaliczony ? " zaliczony" : ""}`, "data-rozdzial": r.id },
    naglowek,
    el(
      "div",
      { class: "rozdzial-postep" },
      pasekPostepu((100 * stan.lekcjeZrobione) / stan.lekcjiRazem, `Rozdział ${r.numer}: zrobione lekcje`),
      el("span", {}, `${stan.lekcjeZrobione} z ${stan.lekcjiRazem} ${lekcji(stan.lekcjiRazem)}`)
    ),
    lista
  );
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
      el("ol", { class: "rozdzialy" }, ROZDZIALY.map((r, i) => kartaRozdzialu(r, stany[i], akademia)))
    );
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
      naZamkniecie: () => idz("akademia"),
    });
  }

  function pokazBossa(r, nastepny) {
    zakonczBiezace();
    const kontener = el("div", { class: "lekcja" });
    element.replaceChildren(kontener);
    biezace = uruchomBossa(kontener, dane, {
      rozdzial: r,
      nastepny: nastepny ? { href: `#akademia/${nastepny.id}/${nastepny.lekcje[0].id}`, tekst: `Rozdział ${nastepny.numer}` } : null,
      naZamkniecie: () => idz("akademia"),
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
