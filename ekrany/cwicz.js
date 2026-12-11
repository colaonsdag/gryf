// Ekran „Ćwicz”: wybór poziomu, quizy, powtórka dnia; uruchamia rundy quizu. Ekran „Poznaj gryf”.

import { el, svg, zastap } from "../dom.js";
import * as postep from "../postep.js";
import { idz } from "../widok.js";
import { ikona } from "../ikony.js";
import { naglowekEkranu, kafel, wyborTrudnosci } from "../ui.js";
import { QUIZY, quiz, uruchomQuiz } from "../quizy.js";
import { uruchomGraj, CWICZENIA_MIKROFONU } from "./graj.js";
import { pokazSciezke } from "./sciezka.js";
import { uruchomBlitz, idRekorduBlitz } from "./blitz.js";
import { uruchomPojedynek } from "./pojedynek.js";
import { uruchomLot, idRekorduLotu } from "./lot.js";
import { uruchomRytm } from "./rytm.js";
import { zbudujPoznaj } from "../poznaj.js";
import { rysujPieciolinie } from "../pieciolinia.js";
import { zbudujGryf } from "../gryf.js";
import { POZIOMY, sprawdzTrudnosc } from "../trudnosc-rdzen.js";
import { doPowtorki } from "../postep-rdzen.js";
import { rundaPowtorki, opisWyniku, kluczWyniku, dopasujDoPoziomu } from "../quiz-rdzen.js";

// Rysunek na karcie quizu pokazuje, na co będzie się patrzeć.
function obrazek(rodzaj, dane) {
  const miejsce = (struna, prog) => dane.miejsca.find((m) => m.struna === struna && m.prog === prog);
  const ramka = el("div", { class: "obrazek", "aria-hidden": "true" });
  if (rodzaj === "dzwiek") {
    let d = "M0 50";
    for (let x = 1; x <= 240; x++) d += ` L${x} ${(50 - 44 * Math.exp(-x / 80) * Math.sin(x / 5)).toFixed(1)}`;
    ramka.append(svg("svg", { viewBox: "-4 0 248 100" }, svg("path", { class: "fala", d })));
  } else if (rodzaj === "nutka") {
    ramka.append(rysujPieciolinie({ nuty: [{ ...miejsce(2, 1).pieciolinia, klasa: 0 }], bezNazwy: true, kolory: "pelne" }));
  } else {
    const gryf = zbudujGryf(ramka, dane, { wycinek: "28 12 320 204" });
    gryf.ustawKropke(miejsce(2, rodzaj === "nazwa" ? 3 : 1), "neutralna");
    if (rodzaj === "progi") gryf.zaznacz(miejsce(2, 3), "neutralna");
  }
  return ramka;
}

function rekordLotu(p, trudnosc) {
  const r = p.rekordy[idRekorduLotu(trudnosc)];
  return r ? `Rekord: ${r.wynik}.` : "";
}

function rekordBlitz(p, trudnosc) {
  const r = p.rekordy[idRekorduBlitz(trudnosc)];
  return r ? `Rekord: ${r.wynik}.` : "";
}

function rekordGraj(p, rodzaj, trudnosc) {
  const r = p.rekordy[`${rodzaj}.${trudnosc}`];
  return r ? `Rekord: ${r.wynik}/10.` : "";
}

export function ekranCwicz(dane) {
  const element = el("section", { class: "ekran", id: "ekran-cwicz", hidden: true });
  document.getElementById("tresc").append(element);
  let runda = null;

  function zakonczRunde() {
    if (runda) runda.zakoncz();
    runda = null;
  }

  function pokazHub() {
    const p = postep.profil();
    const trudnosc = p.ustawienia.trudnosc;
    const opisPoziomu = el("p", { class: "cichy-tekst" }, `Poziom ${POZIOMY[trudnosc].nazwa}: ${POZIOMY[trudnosc].opis}, ${POZIOMY[trudnosc].czasS} s na odpowiedź, punkty ×${POZIOMY[trudnosc].mnoznik}.`);
    const zalegle = dopasujDoPoziomu(doPowtorki(p, postep.dzis(), 200), trudnosc, dane).slice(0, 10).length;
    const karty = QUIZY.map((q) => {
      const rekord = p.rekordy[kluczWyniku(q.rodzaj, trudnosc)];
      return el(
        "article",
        { class: "karta-quizu" },
        el(
          "div",
          { class: "gora-karty" },
          el("span", { class: "kafel-ikona", "data-odcien": q.odcien }, ikona(q.ikona)),
          el("div", {}, el("h3", {}, q.tytul), el("p", { class: "cichy-tekst" }, q.opis))
        ),
        obrazek(q.rodzaj, dane),
        el(
          "div",
          { class: "rzad" },
          el("a", { href: `#cwicz/quiz/${q.rodzaj}/${trudnosc}`, class: "przycisk-a przycisk-glowny", "aria-label": `Graj: ${q.tytul}` }, ikona("graj"), "Graj"),
          el("span", { class: "rekord" }, rekord ? `Rekord: ${opisWyniku(rekord)}` : "Jeszcze bez rekordu")
        )
      );
    });
    zastap(
      element,
      naglowekEkranu({ tytul: "Ćwicz", podtytul: "Krótkie rundy po 10 pytań. Każda odpowiedź to punkty." }),
      el(
        "div",
        { class: "panel" },
        el("div", { class: "panel-naglowek" }, el("h2", {}, "Poziom trudności")),
        wyborTrudnosci(trudnosc, (t) => {
          postep.ustawienie("trudnosc", t);
          pokazHub();
          element.querySelector(`.wybor-trudnosci [data-trudnosc="${t}"]`).focus({ preventScroll: true });
        }),
        opisPoziomu
      ),
      zalegle > 0
        ? kafel({ tytul: "Powtórka dnia", opis: `${zalegle} ${zalegle === 1 ? "rzecz czeka" : zalegle < 5 ? "rzeczy czekają" : "rzeczy czeka"} na powtórkę. Tu najszybciej rośnie opanowanie.`, nazwaIkony: "powtorka", href: "#cwicz/powtorka", odcien: "powtorka", znaczek: String(zalegle) })
        : null,
      el("div", { class: "sekcja" }, el("h2", {}, "Quizy"), el("div", { class: "siatka-kafli" }, karty)),
      el(
        "div",
        { class: "sekcja" },
        el("h2", {}, "Gry na czas"),
        el(
          "div",
          { class: "siatka-kafli" },
          kafel({ tytul: "Blitz 60 s", opis: `Ile nut nazwiesz w minutę? ${rekordBlitz(p, trudnosc)}`, nazwaIkony: "piorun", href: `#cwicz/blitz/${trudnosc}`, odcien: "gra" }),
          kafel({ tytul: "Nuty w locie", opis: `Nazwij nutę, zanim doleci do klucza. Trzy życia. ${rekordLotu(p, trudnosc)}`, nazwaIkony: "nuta", href: `#cwicz/lot/${trudnosc}`, odcien: "gra" }),
          kafel({ tytul: "Pojedynek", opis: "Dwie osoby na jednym telefonie, na zmianę po 5 nut.", nazwaIkony: "tarcza", href: "#cwicz/pojedynek", odcien: "gra" })
        )
      ),
      el(
        "div",
        { class: "sekcja" },
        el("h2", {}, "Graj na gitarze"),
        el("p", { class: "cichy-tekst" }, "Aplikacja słucha gitary przez mikrofon i sprawdza, czy to ten dźwięk."),
        el(
          "div",
          { class: "siatka-kafli" },
          Object.entries(CWICZENIA_MIKROFONU).map(([rodzaj, c]) =>
            kafel({ tytul: c.tytul, opis: `${c.kafel} ${rekordGraj(p, rodzaj, trudnosc)}`, nazwaIkony: c.ikona, href: `#cwicz/${rodzaj}/${trudnosc}`, odcien: "graj", znaczek: "beta" })
          ),
          kafel({ tytul: "Rytm", opis: "Graj nutę na „raz” razem z metronomem albo stukaj w rytm.", nazwaIkony: "metronom", href: `#cwicz/rytm/${trudnosc}`, odcien: "graj", znaczek: "beta" }),
          kafel({ tytul: "Ścieżka", opis: "Melodia nuta po nucie: graj, a kursor idzie dalej.", nazwaIkony: "nuta", href: "#cwicz/sciezka", odcien: "graj", znaczek: "beta" })
        )
      ),
      el(
        "div",
        { class: "sekcja" },
        el("h2", {}, "Odkrywaj"),
        el(
          "div",
          { class: "siatka-kafli" },
          kafel({ tytul: "Poznaj gryf", opis: "Dotknij miejsca na gryfie: usłyszysz dźwięk i zobaczysz nutę.", nazwaIkony: "gryf", href: "#poznaj", odcien: "poznaj" }),
          kafel({ tytul: "Stroik", opis: "Nastrój gitarę przed ćwiczeniem.", nazwaIkony: "stroik", href: "#stroik", odcien: "narzedzie" }),
          kafel({ tytul: "Metronom", opis: "Równe tempo do grania i ćwiczeń.", nazwaIkony: "metronom", href: "#metronom", odcien: "narzedzie" })
        )
      )
    );
  }

  function pokazQuiz(rodzaj, trudnosc) {
    zakonczRunde();
    const kontener = el("div", { class: "quiz" });
    element.replaceChildren(kontener);
    runda = uruchomQuiz(kontener, dane, {
      rodzaj,
      trudnosc,
      naTrudniej: () => idz(`cwicz/quiz/${rodzaj}/${trudnosc === "latwy" ? "sredni" : "trudny"}`),
      naZamkniecie: () => idz("cwicz"),
    });
  }

  function pokazGraj(rodzaj, trudnosc) {
    zakonczRunde();
    const kontener = el("div", { class: "quiz" });
    element.replaceChildren(kontener);
    runda = uruchomGraj(kontener, dane, { rodzaj, trudnosc, naZamkniecie: () => idz("cwicz") });
  }

  function pokazGre(uruchom, trudnosc) {
    zakonczRunde();
    const kontener = el("div", { class: "quiz" });
    element.replaceChildren(kontener);
    runda = uruchom(kontener, dane, { trudnosc, naZamkniecie: () => idz("cwicz") });
  }

  function pokazPowtorke() {
    zakonczRunde();
    const p = postep.profil();
    const { trudnosc, pytania } = rundaPowtorki(doPowtorki(p, postep.dzis(), 200), p.ustawienia.trudnosc, dane, Math.random, postep.wagaDla);
    const kontener = el("div", { class: "quiz" });
    element.replaceChildren(kontener);
    runda = uruchomQuiz(kontener, dane, { rodzaj: "mieszany", trudnosc, pytania, idRekordu: `powtorka.${trudnosc}`, naZamkniecie: () => idz("start") });
  }

  return {
    id: "cwicz",
    tytul: "Ćwicz",
    element,
    wejdz(parametry) {
      if (!dane) {
        element.replaceChildren(el("p", { class: "blad" }, "Nie udało się wczytać danych. Odśwież stronę."));
        return;
      }
      if (parametry[0] === "quiz" && quiz(parametry[1])) {
        this.tytul = quiz(parametry[1]).tytul;
        pokazQuiz(parametry[1], sprawdzTrudnosc(parametry[2] || postep.profil().ustawienia.trudnosc));
      } else if (CWICZENIA_MIKROFONU[parametry[0]]) {
        this.tytul = CWICZENIA_MIKROFONU[parametry[0]].tytul;
        pokazGraj(parametry[0], sprawdzTrudnosc(parametry[1] || postep.profil().ustawienia.trudnosc));
      } else if (parametry[0] === "blitz") {
        this.tytul = "Blitz";
        pokazGre(uruchomBlitz, sprawdzTrudnosc(parametry[1] || postep.profil().ustawienia.trudnosc));
      } else if (parametry[0] === "lot") {
        this.tytul = "Nuty w locie";
        pokazGre(uruchomLot, sprawdzTrudnosc(parametry[1] || postep.profil().ustawienia.trudnosc));
      } else if (parametry[0] === "rytm") {
        this.tytul = "Rytm";
        pokazGre(uruchomRytm, sprawdzTrudnosc(parametry[1] || postep.profil().ustawienia.trudnosc));
      } else if (parametry[0] === "pojedynek") {
        this.tytul = "Pojedynek";
        pokazGre(uruchomPojedynek, postep.profil().ustawienia.trudnosc);
      } else if (parametry[0] === "sciezka") {
        this.tytul = "Ścieżka";
        zakonczRunde();
        runda = pokazSciezke(element, dane, parametry[1] || null, (cel) => idz(cel));
      } else if (parametry[0] === "powtorka") {
        this.tytul = "Powtórka dnia";
        pokazPowtorke();
      } else {
        this.tytul = "Ćwicz";
        zakonczRunde();
        pokazHub();
      }
    },
    wyjdz() {
      zakonczRunde();
    },
  };
}

export function ekranPoznaj(dane) {
  const element = el("section", { class: "ekran", id: "ekran-poznaj", hidden: true });
  document.getElementById("tresc").append(element);
  let zbudowany = false;
  return {
    id: "poznaj",
    zakladka: "cwicz",
    tytul: "Poznaj gryf",
    element,
    wejdz() {
      if (zbudowany) return;
      zbudowany = true;
      zbudujPoznaj(element, dane);
    },
    wyjdz() {},
  };
}
