// Ekran „Ćwicz”: wybór poziomu i trzy zakładki (Quizy, Gry, Z gitarą) na jednym ekranie;
// uruchamia rundy quizów, gry i ćwiczenia z mikrofonem. Ekran „Poznaj gryf”.

import { el, zastap } from "../dom.js";
import * as postep from "../postep.js";
import { idz } from "../widok.js";
import { naglowekEkranu, wyborTrudnosci, przelacznik, przyciskKafel } from "../ui.js";
import { QUIZY, quiz, uruchomQuiz } from "../quizy.js";
import { uruchomGraj, CWICZENIA_MIKROFONU } from "./graj.js";
import { pokazSciezke } from "./sciezka.js";
import { uruchomBlitz, idRekorduBlitz } from "./blitz.js";
import { uruchomPojedynek } from "./pojedynek.js";
import { uruchomLot, idRekorduLotu } from "./lot.js";
import { uruchomRytm } from "./rytm.js";
import { zbudujPoznaj } from "../poznaj.js";
import { POZIOMY, sprawdzTrudnosc } from "../trudnosc-rdzen.js";
import { doPowtorki } from "../postep-rdzen.js";
import { rundaPowtorki, opisWyniku, kluczWyniku, dopasujDoPoziomu } from "../quiz-rdzen.js";

function rekordLotu(p, trudnosc) {
  const r = p.rekordy[idRekorduLotu(trudnosc)];
  return r ? ` Rekord: ${r.wynik}.` : "";
}

function rekordBlitz(p, trudnosc) {
  const r = p.rekordy[idRekorduBlitz(trudnosc)];
  return r ? ` Rekord: ${r.wynik}.` : "";
}

function rekordGraj(p, rodzaj, trudnosc) {
  const r = p.rekordy[`${rodzaj}.${trudnosc}`];
  return r ? ` Rekord: ${r.wynik}/10.` : "";
}

// Zakładki ekranu Ćwicz: adres #cwicz/<zakładka>.
export const ZAKLADKI_CWICZ = [
  { id: "quizy", tekst: "Quizy", nazwaIkony: "pieciolinia" },
  { id: "gry", tekst: "Gry", nazwaIkony: "piorun" },
  { id: "gitara", tekst: "Z gitarą", nazwaIkony: "mikrofon" },
];

export function ekranCwicz(dane) {
  const element = el("section", { class: "ekran", id: "ekran-cwicz", hidden: true });
  document.getElementById("tresc").append(element);
  let runda = null;

  function zakonczRunde() {
    if (runda) runda.zakoncz();
    runda = null;
  }

  function kafleZakladki(zakladka, p, trudnosc) {
    if (zakladka === "gry") {
      return [
        przyciskKafel({ tytul: "Blitz 60 s", opis: `Ile nut nazwiesz w minutę?${rekordBlitz(p, trudnosc)}`, nazwaIkony: "piorun", href: `#cwicz/blitz/${trudnosc}`, odcien: "gra" }),
        przyciskKafel({ tytul: "Nuty w locie", opis: `Nazwij nutę, zanim doleci.${rekordLotu(p, trudnosc)}`, nazwaIkony: "nuta", href: `#cwicz/lot/${trudnosc}`, odcien: "gra" }),
        przyciskKafel({ tytul: "Rytm", opis: "Stukaj albo graj na „raz” z metronomem", nazwaIkony: "metronom", href: `#cwicz/rytm/${trudnosc}`, odcien: "gra" }),
        przyciskKafel({ tytul: "Pojedynek", opis: "Dwie osoby na jednym telefonie", nazwaIkony: "tarcza", href: "#cwicz/pojedynek", odcien: "gra" }),
      ];
    }
    if (zakladka === "gitara") {
      return [
        ...Object.entries(CWICZENIA_MIKROFONU).map(([rodzaj, c]) =>
          przyciskKafel({ tytul: c.tytul, opis: `${c.kafel}${rekordGraj(p, rodzaj, trudnosc)}`, nazwaIkony: c.ikona, href: `#cwicz/${rodzaj}/${trudnosc}`, odcien: "graj", znaczek: "beta" })
        ),
        przyciskKafel({ tytul: "Ścieżka", opis: "Melodia nuta po nucie", nazwaIkony: "nuta", href: "#cwicz/sciezka", odcien: "graj", znaczek: "beta" }),
        przyciskKafel({ tytul: "Stroik", opis: "Najpierw nastrój gitarę", nazwaIkony: "stroik", href: "#stroik", odcien: "narzedzie" }),
      ];
    }
    return QUIZY.map((q) => {
      const rekord = p.rekordy[kluczWyniku(q.rodzaj, trudnosc)];
      return przyciskKafel({
        tytul: q.tytul,
        opis: `${q.opis} ${rekord ? `Rekord: ${opisWyniku(rekord)}.` : ""}`.trim(),
        nazwaIkony: q.ikona,
        href: `#cwicz/quiz/${q.rodzaj}/${trudnosc}`,
        odcien: q.odcien,
        etykieta: `Graj: ${q.tytul}`,
      });
    });
  }

  function pokazHub(zakladka) {
    const p = postep.profil();
    const trudnosc = p.ustawienia.trudnosc;
    const poziom = POZIOMY[trudnosc];
    const zalegle = dopasujDoPoziomu(doPowtorki(p, postep.dzis(), 200), trudnosc, dane).slice(0, 10).length;
    const zmienZakladke = (id) => {
      location.replace(`#cwicz/${id}`);
    };
    zastap(
      element,
      el(
        "div",
        { class: "naglowek-z-poziomem" },
        naglowekEkranu({ tytul: "Ćwicz", podtytul: `Poziom ${poziom.nazwa}: ${poziom.czasS} s na odpowiedź, punkty ×${poziom.mnoznik}` }),
        wyborTrudnosci(trudnosc, (t) => {
          postep.ustawienie("trudnosc", t);
          pokazHub(zakladka);
          element.querySelector(`.wybor-trudnosci [data-trudnosc="${t}"]`).focus({ preventScroll: true });
        })
      ),
      przelacznik({ opcje: ZAKLADKI_CWICZ, wartosc: zakladka, zmien: zmienZakladke, etykieta: "Rodzaj ćwiczeń" }),
      el(
        "div",
        { class: "panel-zakladki", role: "tabpanel", "aria-label": ZAKLADKI_CWICZ.find((z) => z.id === zakladka).tekst },
        zakladka === "quizy"
          ? przyciskKafel({
              tytul: zalegle > 0 ? "Powtórka dnia" : "Szybka runda",
              opis: zalegle > 0 ? `${zalegle} do powtórki: tu najszybciej rośnie opanowanie` : "Mieszanka wszystkich quizów",
              nazwaIkony: zalegle > 0 ? "powtorka" : "graj",
              href: "#cwicz/powtorka",
              glowny: true,
              znaczek: zalegle > 0 ? String(zalegle) : null,
            })
          : null,
        el("div", { class: "siatka-wyboru jedna-kolumna" }, kafleZakladki(zakladka, p, trudnosc))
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
      naZamkniecie: () => idz("cwicz/quizy"),
    });
  }

  function pokazGraj(rodzaj, trudnosc) {
    zakonczRunde();
    const kontener = el("div", { class: "quiz" });
    element.replaceChildren(kontener);
    runda = uruchomGraj(kontener, dane, { rodzaj, trudnosc, naZamkniecie: () => idz("cwicz/gitara") });
  }

  function pokazGre(uruchom, trudnosc) {
    zakonczRunde();
    const kontener = el("div", { class: "quiz" });
    element.replaceChildren(kontener);
    runda = uruchom(kontener, dane, { trudnosc, naZamkniecie: () => idz("cwicz/gry") });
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
        const zakladka = ZAKLADKI_CWICZ.some((z) => z.id === parametry[0]) ? parametry[0] : "quizy";
        if (parametry.length && parametry[0] !== zakladka) history.replaceState(null, "", `#cwicz/${zakladka}`);
        pokazHub(zakladka);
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
    zakladka: "start",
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
