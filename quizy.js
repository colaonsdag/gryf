// Quizy: wybór quizu i poziomu, runda 10 pytań, odpowiedź, wynik końcowy. Nic nie robi przy imporcie.

import { el, svg } from "./dom.js";
import { wczytaj, zapisz } from "./pamiec.js";
import * as audio from "./audio.js";
import { rysujPieciolinie } from "./pieciolinia.js";
import { zbudujGryf } from "./gryf.js";
import { zbudujDodaj } from "./telefon.js";
import {
  DLUGOSC_RUNDY,
  czyWyzej,
  listaDoPowtorki,
  losujRunde,
  nazwaDzwieku,
  nutaPytania,
  przyciskiKlas,
  sprawdz,
  zaktualizujNajlepszy,
} from "./quiz-rdzen.js";

const KLUCZ_WYNIKOW = "gryf.wyniki";
const OPOZNIENIE_DZWIEKU = 1.4; // sekundy między wzorcem a pytanym dźwiękiem

const MIEJSCA = ["struny 1–3", "wszystkie struny", "krzyżyki i bemole", "cały gryf do XII progu"];

const QUIZY = [
  { rodzaj: "dzwiek", tytul: "Jaki to dźwięk?", opis: "Posłuchaj i nazwij dźwięk.", poziomy: ["c, e, g", "od c do g", "gama C-dur", "z krzyżykami i bemolami"] },
  { rodzaj: "nutka", tytul: "Jaka to nutka?", opis: "Nazwij nutę z pięciolinii.", poziomy: MIEJSCA },
  { rodzaj: "nazwa", tytul: "Jak się nazywa?", opis: "Nazwij dźwięk z gryfu.", poziomy: MIEJSCA },
  { rodzaj: "progi", tytul: "Który próg?", opis: "Znajdź nutę na gryfie.", poziomy: MIEJSCA },
];

// Rysunek na karcie quizu pokazuje, na co będzie się patrzeć.
function obrazek(rodzaj, dane) {
  const miejsce = (struna, prog) => dane.miejsca.find((m) => m.struna === struna && m.prog === prog);
  const ramka = el("div", { class: "obrazek", "aria-hidden": "true" });
  if (rodzaj === "dzwiek") {
    let d = "M0 50";
    for (let x = 1; x <= 240; x++) d += ` L${x} ${(50 - 44 * Math.exp(-x / 80) * Math.sin(x / 5)).toFixed(1)}`;
    ramka.append(svg("svg", { viewBox: "-4 0 248 100" }, svg("path", { class: "fala", d })));
  } else if (rodzaj === "nutka") {
    ramka.append(rysujPieciolinie({ nuty: [miejsce(2, 1).pieciolinia], bezNazwy: true }));
  } else {
    const gryf = zbudujGryf(ramka, dane, { wycinek: "28 12 320 204" });
    gryf.ustawKropke(miejsce(2, rodzaj === "nazwa" ? 3 : 1), "neutralna");
    if (rodzaj === "progi") gryf.zaznacz(miejsce(2, 3), "neutralna");
  }
  return ramka;
}

function ikona(dobrze) {
  const rysunek = dobrze
    ? svg("path", { d: "M4 13 L10 19 L21 6", class: "ikona-ptaszek" })
    : svg("path", { d: "M5 5 L19 19 M19 5 L5 19", class: "ikona-krzyzyk" });
  return svg("svg", { viewBox: "0 0 26 26", class: dobrze ? "ikona ikona-dobrze" : "ikona ikona-zle", "aria-hidden": "true" }, rysunek);
}

export function zbudujQuizy(panel, dane) {
  if (!dane) {
    panel.replaceChildren(el("p", { class: "blad" }, "Nie udało się wczytać danych. Odśwież stronę."));
    return;
  }
  let wyniki = wczytaj(KLUCZ_WYNIKOW, {});
  if (!wyniki || typeof wyniki !== "object" || Array.isArray(wyniki)) wyniki = {};
  let sesja = null;
  let ekran = "wybor";

  function quiz(rodzaj) {
    return QUIZY.find((q) => q.rodzaj === rodzaj);
  }

  function pokazWybor() {
    ekran = "wybor";
    sesja = null;
    audio.ucisz();
    panel.removeAttribute("data-quiz");
    panel.removeAttribute("data-stan");
    const karty = QUIZY.map((q) =>
      el(
        "article",
        { class: "karta karta-quizu" },
        el("h3", {}, q.tytul),
        el("p", { class: "opis" }, q.opis),
        obrazek(q.rodzaj, dane),
        el(
          "div",
          { class: "poziomy" },
          [1, 2, 3, 4].map((poziom) => {
            const najlepszy = wyniki[`${q.rodzaj}.${poziom}`];
            return el(
              "button",
              { type: "button", class: "poziom", onclick: () => startRundy(q.rodzaj, poziom) },
              el("span", { class: "poziom-nazwa", "aria-label": `Poziom ${poziom}` }, String(poziom)),
              el("span", { class: "poziom-opis" }, q.poziomy[poziom - 1]),
              el("span", { class: "najlepszy" }, Number.isFinite(najlepszy) ? `${najlepszy} z ${DLUGOSC_RUNDY}` : "")
            );
          })
        )
      )
    );
    const dodaj = zbudujDodaj();
    panel.replaceChildren(el("div", { class: "karty-quizow" }, karty), ...(dodaj ? [dodaj] : []));
  }

  // Gryf zwarty (progi 0-4) tylko na poziomach 1-3 i na wąskim ekranie telefonu.
  function czyZwarty() {
    if (sesja.poziom > 3 || typeof matchMedia !== "function") return false;
    return matchMedia("(max-width: 600px)").matches;
  }

  function startRundy(rodzaj, poziom) {
    sesja = {
      rodzaj,
      poziom,
      pytania: losujRunde(rodzaj, poziom, dane, Math.random),
      nr: 0,
      wynik: 0,
      odpowiedzi: [],
      odpowiedziano: false,
    };
    pokazPytanie();
  }

  function miejsceZPytania(p) {
    return dane.miejsca.find((m) => m.struna === p.struna && m.prog === p.prog);
  }

  function pokazPytanie() {
    ekran = "pytanie";
    audio.ucisz();
    sesja.odpowiedziano = false;
    panel.setAttribute("data-quiz", sesja.rodzaj);
    panel.setAttribute("data-stan", "pytanie");
    const p = sesja.pytania[sesja.nr];
    const q = quiz(sesja.rodzaj);
    const nuta = nutaPytania(p, dane);
    const nazwa = nazwaDzwieku(p, dane);
    const miejsce = miejsceZPytania(p);

    const wynikEl = el("span", { class: "wynik-biezacy" }, `Wynik: ${sesja.wynik}`);
    const pytanie = {
      dzwiek: "Jaki dźwięk słychać po wzorcu c?",
      nutka: "Jaka to nutka?",
      nazwa: "Jak się nazywa dźwięk w tym miejscu?",
      progi: sesja.poziom <= 2 ? `Znajdź nutę ${nazwa} na strunie ${p.struna}` : `Znajdź tę nutę na strunie ${p.struna}`,
    }[sesja.rodzaj];
    const pasek = el(
      "div",
      { class: "quiz-pasek" },
      el("h2", {}, pytanie),
      el("span", { class: "postep" }, `Poziom ${sesja.poziom}`),
      el("span", { class: "postep" }, `Pytanie ${sesja.nr + 1} z ${DLUGOSC_RUNDY}`),
      wynikEl,
      el("button", { type: "button", onclick: pokazWybor }, "Zakończ")
    );

    // Pięciolinia i gryf są zawsze na swoim miejscu. Nuta, która byłaby odpowiedzią, pojawia się dopiero po niej.
    const nutaWPytaniu = sesja.rodzaj === "nutka" || sesja.rodzaj === "progi";
    const blokPieciolinii = el("div", { class: "blok-pieciolinii" }, rysujPieciolinie({ nuty: nutaWPytaniu ? [nuta] : [], bezNazwy: true }));

    const blokGryfu = el("div", { class: "gryf-ramka" });
    const gryf = zbudujGryf(blokGryfu, dane, {
      etykieta: "Gryf gitary",
      zwarty: czyZwarty(),
      onWybor: sesja.rodzaj === "progi" ? (m) => odpowiedz({ struna: m.struna, prog: m.prog }, m) : undefined,
    });
    if (sesja.rodzaj === "nazwa") gryf.ustawKropke(miejsce, "neutralna");
    if (sesja.rodzaj === "progi") gryf.ograniczDoStruny(p.struna);

    const scena = el("div", { class: "scena" }, blokPieciolinii, blokGryfu);

    const odpowiedzi = el("div", { class: "odpowiedzi", role: "group", "aria-label": "Odpowiedzi" });
    const przyciskiOdp = new Map();
    if (sesja.rodzaj !== "progi") {
      for (const { klasa, przycisk } of przyciskiKlas(sesja.rodzaj, sesja.poziom, dane)) {
        const b = el("button", { type: "button", class: "odpowiedz", onclick: () => odpowiedz(klasa, null) }, przycisk);
        przyciskiOdp.set(klasa, b);
        odpowiedzi.append(b);
      }
    }

    odpowiedzi.classList.toggle("duzo", przyciskiOdp.size > 7);

    const komunikat = el("span", { class: "komunikat", role: "status", "aria-live": "polite" });
    const nastepne = el("button", { type: "button", class: "glowny duzy", hidden: true, onclick: nastepnePytanie }, "Następne");
    const pasekWyniku = el("div", { class: "wynik-pasek" }, komunikat);
    if (sesja.rodzaj === "dzwiek") {
      pasekWyniku.append(
        el("button", { type: "button", class: "duzy", onclick: () => grajWzorzec(false) }, "Wzorzec c"),
        el("button", { type: "button", class: "duzy", onclick: () => grajWzorzec(true) }, "Jeszcze raz")
      );
    }
    pasekWyniku.append(nastepne);

    panel.replaceChildren(pasek, scena, odpowiedzi, pasekWyniku);

    function grajWzorzec(zPytaniem) {
      audio.ucisz();
      audio.zagrajDzwiek(dane.dzwiek.wzorzec_midi);
      if (zPytaniem) audio.zagrajDzwiek(p.midi, dane.a4, audio.teraz() + OPOZNIENIE_DZWIEKU);
    }

    function odpowiedz(w, kliknieteMiejsce) {
      if (sesja.odpowiedziano || ekran !== "pytanie") return;
      sesja.odpowiedziano = true;
      panel.setAttribute("data-stan", "odpowiedziano");
      const dobrze = sprawdz(p, w);
      sesja.odpowiedzi.push({ pytanie: p, dobrze });
      if (dobrze) sesja.wynik += 1;
      wynikEl.textContent = `Wynik: ${sesja.wynik}`;

      for (const [klasa, b] of przyciskiOdp) {
        b.disabled = true;
        if (klasa === p.klasa) b.classList.add("poprawna");
        else if (klasa === w) b.classList.add("bledna");
      }
      gryf.zablokuj(true);

      // Pokaż, jak jest naprawdę.
      if (!nutaWPytaniu) blokPieciolinii.replaceChildren(rysujPieciolinie({ nuty: [nuta], nazwa }));
      gryf.ustawKropke(miejsce, "dobrze");
      if (sesja.rodzaj === "progi" && !dobrze && kliknieteMiejsce) gryf.zaznacz(kliknieteMiejsce, "zle");

      const dopisek = sesja.rodzaj === "progi" ? `, próg ${p.prog}` : "";
      komunikat.replaceChildren(
        ikona(dobrze),
        el("span", { class: dobrze ? "tekst-dobrze" : "tekst-zle" }, dobrze ? "Dobrze" : `To było ${nazwa}${dopisek}`)
      );
      komunikat.classList.toggle("dobrze", dobrze);
      komunikat.classList.toggle("zle", !dobrze);
      nastepne.hidden = false;
      nastepne.focus();

      audio.ucisz();
      audio.zagrajDzwiek(p.midi, dane.a4);
    }

    if (sesja.rodzaj === "dzwiek") grajWzorzec(true);
  }

  function nastepnePytanie() {
    if (!sesja || !sesja.odpowiedziano) return;
    if (sesja.nr + 1 < DLUGOSC_RUNDY) {
      sesja.nr += 1;
      pokazPytanie();
    } else {
      pokazKoniec();
    }
  }

  function pokazKoniec() {
    ekran = "koniec";
    audio.ucisz();
    panel.removeAttribute("data-quiz");
    panel.removeAttribute("data-stan");
    const { rodzaj, poziom, wynik } = sesja;
    wyniki = zaktualizujNajlepszy(wyniki, rodzaj, poziom, wynik);
    zapisz(KLUCZ_WYNIKOW, wyniki);
    const powtorka = listaDoPowtorki(sesja.odpowiedzi, dane);
    const najlepszy = wyniki[`${rodzaj}.${poziom}`];
    const przyciski = [
      el("button", { type: "button", class: "glowny duzy", onclick: () => startRundy(rodzaj, poziom) }, "Jeszcze raz"),
    ];
    if (czyWyzej(wynik, poziom)) {
      przyciski.push(el("button", { type: "button", class: "duzy", onclick: () => startRundy(rodzaj, poziom + 1) }, "Wyżej"));
    }
    przyciski.push(el("button", { type: "button", class: "duzy", onclick: pokazWybor }, "Wybór quizu"));
    panel.replaceChildren(
      el(
        "section",
        { class: "karta koniec", "aria-labelledby": "koniec-tytul" },
        el("h2", { id: "koniec-tytul" }, `${quiz(rodzaj).tytul} Poziom ${poziom}: koniec rundy`),
        el("p", { class: "wynik-duzy" }, `${wynik} z ${DLUGOSC_RUNDY}`),
        el("p", {}, `Najlepszy wynik na tym poziomie: ${najlepszy} z ${DLUGOSC_RUNDY}`),
        el("p", {}, powtorka.length > 0 ? `Do powtórzenia: ${powtorka.join(", ")}` : "Bez błędów. Świetnie!"),
        el("div", { class: "rzad" }, przyciski)
      )
    );
    panel.querySelector("button").focus();
  }

  document.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" || e.repeat || e.defaultPrevented) return;
    if (panel.hidden || ekran !== "pytanie" || !sesja || !sesja.odpowiedziano) return;
    e.preventDefault();
    nastepnePytanie();
  });

  pokazWybor();
}
