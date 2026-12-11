// Runda quizu: 10 pytań na czas, punkty z silnika postępu, podsumowanie. Nic nie robi przy imporcie.
// Pytania w rundzie mogą być różnych rodzajów (powtórka dnia miesza quizy).

import { el, svg } from "./dom.js";
import * as audio from "./audio.js";
import * as postep from "./postep.js";
import { rysujPieciolinie } from "./pieciolinia.js";
import { zbudujGryf, czyPion } from "./gryf.js";
import { ikona } from "./ikony.js";
import { rysujGryfka } from "./maskotka.js";
import { dzwiekUI } from "./dzwieki-ui.js";
import { plusPunkty, konfetti, pasekPostepu, wstrzymajNagrody } from "./ui.js";
import { POZIOMY } from "./trudnosc-rdzen.js";
import { mnoznikSerii } from "./postep-rdzen.js";
import {
  DLUGOSC_RUNDY,
  kluczUmiejetnosci,
  kluczWyniku,
  limitCzasu,
  listaDoPowtorki,
  losujRunde,
  nazwaDzwieku,
  nutaPytania,
  odlicz,
  przyciskiKlas,
  sprawdz,
} from "./quiz-rdzen.js";

const KONCOWKA = 3; // ostatnie sekundy odliczania są wyróżnione
const OCHRONA_MS = 500; // po końcu czasu spóźnione stuknięcie nie przeskakuje pytania
const OPOZNIENIE_DZWIEKU = 1.4; // sekundy między wzorcem a pytanym dźwiękiem

export const QUIZY = [
  { rodzaj: "dzwiek", tytul: "Jaki to dźwięk?", opis: "Posłuchaj i nazwij dźwięk.", ikona: "ucho", odcien: "sluch" },
  { rodzaj: "nutka", tytul: "Jaka to nutka?", opis: "Nazwij nutę z pięciolinii.", ikona: "pieciolinia", odcien: "nuty" },
  { rodzaj: "nazwa", tytul: "Jak się nazywa?", opis: "Nazwij dźwięk wskazany na gryfie.", ikona: "gryf", odcien: "gryf" },
  { rodzaj: "progi", tytul: "Który próg?", opis: "Znajdź nutę na gryfie.", ikona: "kotwica", odcien: "progi" },
];

export const quiz = (rodzaj) => QUIZY.find((q) => q.rodzaj === rodzaj);

function ikonaWyniku(dobrze) {
  return ikona(dobrze ? "ptaszek" : "krzyzyk");
}

export function pierscienCzasu() {
  const r = 23;
  const obwod = 2 * Math.PI * r;
  const luk = svg("circle", { class: "czas-luk", cx: 27, cy: 27, r, "stroke-dasharray": obwod, "stroke-dashoffset": 0 });
  const liczba = el("span", { class: "czas-liczba", role: "timer", "aria-label": "Czas na odpowiedź" });
  const blok = el("div", { class: "czas" }, svg("svg", { viewBox: "0 0 54 54", "aria-hidden": "true" }, svg("circle", { class: "czas-tlo", cx: 27, cy: 27, r }), luk), liczba);
  return {
    element: blok,
    ustaw(zostaloMs, limitMs) {
      const sekundy = Math.ceil(zostaloMs / 1000);
      luk.setAttribute("stroke-dashoffset", String(obwod * (1 - zostaloMs / limitMs)));
      liczba.textContent = String(sekundy);
      blok.classList.toggle("koncowka", sekundy <= KONCOWKA);
    },
  };
}

// Kropki postępu rundy: wyniki[i] true/false dla zrobionych, „teraz” dla bieżącej.
export function kropkiRundy(ile, nr, wyniki) {
  return el(
    "div",
    { class: "kropki-rundy", "aria-label": `Zadanie ${nr + 1} z ${ile}`, role: "img" },
    Array.from({ length: ile }, (_, i) => el("span", { class: wyniki[i] === true ? "dobrze" : wyniki[i] === false ? "zle" : i === nr ? "teraz" : "" }))
  );
}

function kolorySesji(trudnosc) {
  return postep.profil().ustawienia.kolory ? POZIOMY[trudnosc].kolory : "brak";
}

function czyZwarty(trudnosc, rodzaj) {
  if (trudnosc === "trudny" || typeof matchMedia !== "function") return false;
  if (rodzaj === "progi" && trudnosc !== "latwy") return false;
  return matchMedia("(max-width: 600px)").matches;
}

// opcje: {rodzaj, trudnosc, pytania?, tytul, idRekordu?, naKoniec(): void, naZamkniecie(): void}
export function uruchomQuiz(kontener, dane, opcje) {
  const trudnosc = opcje.trudnosc;
  const kolory = kolorySesji(trudnosc);
  const limitMs = limitCzasu(trudnosc) * 1000;
  const nowePytania = () => opcje.pytania || losujRunde(opcje.rodzaj, trudnosc, dane, Math.random, postep.wagaDla);
  let sesja = null;
  let odliczanie = null;
  let ekran = "pytanie";
  let sprzatnij = () => {};

  function zatrzymajCzas() {
    clearInterval(odliczanie);
    odliczanie = null;
  }

  function start() {
    document.body.classList.add("w-rundzie");
    wstrzymajNagrody(true);
    sesja = {
      pytania: nowePytania(),
      nr: 0,
      wynik: 0,
      czas: 0,
      punkty: 0,
      seria: 0,
      najdluzszaSeria: 0,
      ochronaDo: 0,
      odpowiedzi: [],
      odpowiedziano: false,
    };
    dzwiekUI("start");
    pokazPytanie();
  }

  function miejsceZPytania(p) {
    return dane.miejsca.find((m) => m.struna === p.struna && m.prog === p.prog);
  }

  function pokazPytanie() {
    ekran = "pytanie";
    zatrzymajCzas();
    audio.ucisz();
    sesja.odpowiedziano = false;
    const p = sesja.pytania[sesja.nr];
    const nuta = { ...nutaPytania(p, dane), klasa: p.klasa };
    const nazwa = nazwaDzwieku(p, dane);
    const miejsce = miejsceZPytania(p);
    kontener.className = `quiz kolory-${kolory}`;
    kontener.dataset.quiz = p.rodzaj;

    // Pasek u góry: zamknięcie, kropki rundy, punkty i mnożnik serii.
    const kropki = el(
      "div",
      { class: "kropki-rundy", "aria-label": `Pytanie ${sesja.nr + 1} z ${DLUGOSC_RUNDY}`, role: "img" },
      sesja.pytania.map((_, i) => {
        const o = sesja.odpowiedzi[i];
        return el("span", { class: o ? (o.dobrze ? "dobrze" : "zle") : i === sesja.nr ? "teraz" : "" });
      })
    );
    const licznikPunktow = el("span", { class: "chip chip-punkty liczby" }, ikona("gwiazda"), String(sesja.punkty));
    const mnoznik = el("span", { class: "mnoznik", hidden: mnoznikSerii(sesja.seria) === 1 }, `×${mnoznikSerii(sesja.seria)}`);
    const gora = el(
      "div",
      { class: "quiz-gora" },
      el("button", { type: "button", class: "ikonowy cichy", "aria-label": "Zakończ rundę", onclick: zamknij }, ikona("zamknij")),
      kropki,
      el("div", { class: "licznik-quizu" }, mnoznik, licznikPunktow)
    );

    const tresc = {
      dzwiek: "Jaki dźwięk słychać po wzorcu c?",
      nutka: "Jaka to nutka?",
      nazwa: "Jak się nazywa ten dźwięk?",
      progi: trudnosc === "latwy" ? `Znajdź ${nazwa} na strunie ${p.struna}` : `Znajdź tę nutę na strunie ${p.struna}`,
    }[p.rodzaj];
    const czas = pierscienCzasu();
    const pytanie = el("div", { class: "quiz-pytanie" }, el("h2", {}, tresc), czas.element);

    // Pięciolinia i gryf zawsze na swoim miejscu. Nuta, która byłaby odpowiedzią, pojawia się dopiero po niej.
    const nutaWPytaniu = p.rodzaj === "nutka" || p.rodzaj === "progi";
    const blokPieciolinii = el("div", { class: "blok-pieciolinii" }, rysujPieciolinie({ nuty: nutaWPytaniu ? [nuta] : [], bezNazwy: true, kolory: "brak" }));
    const blokGryfu = el("div", { class: "gryf-ramka" });
    const zwarty = czyZwarty(trudnosc, p.rodzaj);
    // Szukanie na całym gryfie palcem: na telefonie pionowy gryf, żeby pola były duże.
    const pion = !zwarty && p.rodzaj === "progi" && czyPion();
    const gryf = zbudujGryf(blokGryfu, dane, {
      etykieta: "Gryf gitary",
      zwarty,
      pion,
      progiZwarte: POZIOMY[trudnosc].maxProg <= 4 ? 4 : 5,
      kolory,
      onWybor: p.rodzaj === "progi" ? (m) => odpowiedz({ struna: m.struna, prog: m.prog }, m) : undefined,
    });
    if (p.rodzaj === "nazwa") gryf.ustawKropke(miejsce, "neutralna");
    if (p.rodzaj === "progi") gryf.ograniczDoStruny(p.struna);
    const scena = el("div", { class: pion ? "scena pionowa" : "scena" }, blokPieciolinii, blokGryfu);

    const odpowiedzi = el("div", { class: "odpowiedzi", role: "group", "aria-label": "Odpowiedzi" });
    const przyciskiOdp = new Map();
    if (p.rodzaj !== "progi") {
      for (const { klasa, przycisk } of przyciskiKlas(p.rodzaj, trudnosc, dane)) {
        const b = el(
          "button",
          { type: "button", class: `odpowiedz k${klasa}`, onclick: (e) => odpowiedz(klasa, null, false, e.currentTarget) },
          kolory !== "brak" ? el("i", { class: "kolor-dzwieku", "aria-hidden": "true" }) : null,
          przycisk
        );
        przyciskiOdp.set(klasa, b);
        odpowiedzi.append(b);
      }
    }
    odpowiedzi.classList.toggle("duzo", przyciskiOdp.size > 7);

    const informacja = el("div", { class: "informacja", role: "status", "aria-live": "polite" });
    const nastepne = el("button", { type: "button", class: "glowny duzy", onclick: nastepnePytanie }, sesja.nr + 1 < DLUGOSC_RUNDY ? "Dalej" : "Wynik");
    const przyciskiDzwieku =
      p.rodzaj === "dzwiek"
        ? [
            el("button", { type: "button", class: "duzy", "aria-label": "Wzorzec c", onclick: () => grajWzorzec(false) }, ikona("glosnik"), el("span", { class: "napis-przycisku", "aria-hidden": "true" }, "Wzorzec c")),
            el("button", { type: "button", class: "duzy", "aria-label": "Jeszcze raz", onclick: () => grajWzorzec(true) }, ikona("powtorka"), el("span", { class: "napis-przycisku", "aria-hidden": "true" }, "Jeszcze raz")),
          ]
        : [];
    function informacjaPrzed() {
      informacja.className = "informacja";
      informacja.replaceChildren(
        rysujGryfka({ nastroj: "mysli", rozmiar: 56 }),
        el("div", { class: "teksty" }, el("strong", {}, "Twoja kolej"), el("span", {}, `${POZIOMY[trudnosc].nazwa} poziom, ${limitCzasu(trudnosc)} s na odpowiedź`)),
        el("div", { class: "informacja-przyciski" }, przyciskiDzwieku)
      );
    }
    informacjaPrzed();

    let zostalo = limitMs;
    czas.ustaw(zostalo, limitMs);
    kontener.replaceChildren(gora, pytanie, scena, odpowiedzi, informacja);

    function grajWzorzec(zPytaniem) {
      audio.ucisz();
      audio.zagrajDzwiek(dane.dzwiek.wzorzec_midi, dane.a4);
      if (zPytaniem) audio.zagrajDzwiek(p.midi, dane.a4, audio.teraz() + OPOZNIENIE_DZWIEKU);
    }

    function odpowiedz(w, kliknieteMiejsce, koniecCzasu = false, zrodlo = null) {
      if (!sesja || sesja.odpowiedziano || ekran !== "pytanie") return;
      zatrzymajCzas();
      sesja.odpowiedziano = true;
      const czasMs = limitMs - zostalo;
      sesja.czas += czasMs / 1000;
      sesja.ochronaDo = koniecCzasu ? performance.now() + OCHRONA_MS : 0;
      const dobrze = sprawdz(p, w);
      sesja.seria = dobrze ? sesja.seria + 1 : 0;
      sesja.najdluzszaSeria = Math.max(sesja.najdluzszaSeria, sesja.seria);
      sesja.odpowiedzi.push({ pytanie: p, dobrze });
      if (dobrze) sesja.wynik += 1;
      const punkty = postep.zglosOdpowiedz({
        umiejetnosc: kluczUmiejetnosci(p, dane),
        dobrze,
        czasMs,
        trudnosc,
        seria: sesja.seria,
        zrodlo: "quiz",
      });
      sesja.punkty += punkty;

      for (const [klasa, b] of przyciskiOdp) {
        b.disabled = true;
        if (klasa === p.klasa) b.classList.add("poprawna");
        else if (klasa === w) b.classList.add("bledna");
      }
      gryf.zablokuj(true);
      if (!nutaWPytaniu) blokPieciolinii.replaceChildren(rysujPieciolinie({ nuty: [nuta], nazwa, kolory }));
      gryf.ustawKropke(miejsce, "dobrze", nazwa.length <= 3 ? nazwa : null);
      gryf.blysk(miejsce);
      if (p.rodzaj === "progi" && !dobrze && kliknieteMiejsce) gryf.zaznacz(kliknieteMiejsce, "zle");

      // Liczniki u góry.
      licznikPunktow.lastChild.textContent = String(sesja.punkty);
      const m = mnoznikSerii(sesja.seria);
      mnoznik.hidden = m === 1;
      mnoznik.textContent = `×${m}`;
      if (dobrze && (sesja.seria === 5 || sesja.seria === 10)) {
        mnoznik.classList.remove("pojawia");
        void mnoznik.offsetWidth;
        mnoznik.classList.add("pojawia");
        dzwiekUI("seria");
      } else dzwiekUI(dobrze ? "dobrze" : "zle");
      kropki.children[sesja.nr].className = dobrze ? "dobrze" : "zle";
      if (dobrze) plusPunkty(punkty, zrodlo || (kliknieteMiejsce ? blokGryfu : licznikPunktow));

      const dopisek = p.rodzaj === "progi" ? `, próg ${p.prog}` : "";
      const pochwaly = ["Dobrze!", "Świetnie!", "Tak jest!", "Brawo!", "Pięknie!"];
      informacja.className = `informacja ${dobrze ? "dobrze" : "zle"}`;
      informacja.replaceChildren(
        rysujGryfka({ nastroj: dobrze ? "radosc" : "zacheta", rozmiar: 56 }),
        el(
          "div",
          { class: "teksty" },
          el("strong", {}, dobrze ? pochwaly[sesja.wynik % pochwaly.length] : koniecCzasu ? "Czas minął" : "Prawie"),
          el("span", {}, dobrze ? `+${punkty} pkt${dopisek ? ` (${nazwa}${dopisek})` : ""}` : `To było ${nazwa}${dopisek}`)
        ),
        el("div", { class: "informacja-przyciski" }, przyciskiDzwieku, nastepne)
      );
      nastepne.focus({ preventScroll: true });

      audio.ucisz();
      audio.zagrajDzwiek(p.midi, dane.a4);
    }

    if (p.rodzaj === "dzwiek") grajWzorzec(true);

    // W quizie ze słuchu czas rusza dopiero wtedy, gdy zabrzmi pytany dźwięk.
    let zwloka = p.rodzaj === "dzwiek" ? OPOZNIENIE_DZWIEKU * 1000 : 0;
    let ostatnio = performance.now();
    odliczanie = setInterval(() => {
      const teraz = performance.now();
      const uplynelo = teraz - ostatnio;
      const widoczne = !document.hidden && kontener.isConnected && !kontener.closest("[hidden]");
      ostatnio = teraz;
      if (zwloka > 0) {
        zwloka = odlicz(zwloka, uplynelo, widoczne);
        return;
      }
      zostalo = odlicz(zostalo, uplynelo, widoczne);
      czas.ustaw(zostalo, limitMs);
      if (zostalo === 0) odpowiedz(null, null, true);
    }, 100);
  }

  function nastepnePytanie() {
    if (!sesja || !sesja.odpowiedziano || performance.now() < sesja.ochronaDo) return;
    if (sesja.nr + 1 < DLUGOSC_RUNDY) {
      sesja.nr += 1;
      pokazPytanie();
    } else {
      pokazKoniec();
    }
  }

  function pokazKoniec() {
    ekran = "koniec";
    zatrzymajCzas();
    audio.ucisz();
    const { wynik, czas, punkty } = sesja;
    const idRekordu = opcje.idRekordu || kluczWyniku(opcje.rodzaj, trudnosc);
    const { premia, nagrody } = postep.zglosUkonczenie({ rodzaj: "quiz", id: idRekordu, trudnosc, wynik, maks: DLUGOSC_RUNDY, czas: Math.round(czas), punkty });
    const rekord = nagrody.some((n) => n.rodzaj === "rekord" && !n.pierwszy);
    const nastroj = wynik === DLUGOSC_RUNDY ? "swieto" : wynik >= 7 ? "radosc" : "zacheta";
    const naglowek = wynik === DLUGOSC_RUNDY ? "Bez jednego błędu!" : wynik >= 7 ? "Bardzo dobrze!" : wynik >= 4 ? "Dobra robota, ćwicz dalej" : "Każda runda uczy. Jeszcze raz?";
    const powtorka = listaDoPowtorki(sesja.odpowiedzi, dane);
    const przyciski = [el("button", { type: "button", class: "glowny duzy", onclick: start }, ikona("powtorka"), "Jeszcze raz")];
    if (opcje.naTrudniej && wynik >= 9 && trudnosc !== "trudny") {
      przyciski.push(el("button", { type: "button", class: "duzy", onclick: opcje.naTrudniej }, "Trudniej"));
    }
    przyciski.push(el("button", { type: "button", class: "duzy", onclick: zamknij }, "Gotowe"));
    kontener.className = "quiz";
    kontener.replaceChildren(
      el(
        "section",
        { class: "podsumowanie", "aria-labelledby": "koniec-tytul" },
        rysujGryfka({ nastroj, rozmiar: 132 }),
        el("h2", { id: "koniec-tytul" }, naglowek),
        el("p", { class: "wynik-duzy" }, `${wynik}/${DLUGOSC_RUNDY}`),
        pasekPostepu((100 * wynik) / DLUGOSC_RUNDY, "Dobre odpowiedzi"),
        el(
          "div",
          { class: "statystyki" },
          el("div", { class: "statystyka" }, el("strong", {}, `+${punkty + premia}`), el("span", {}, premia ? `punktów, ${premia} za ukończenie` : "punktów")),
          el("div", { class: "statystyka" }, el("strong", {}, `${Math.round(czas)} s`), el("span", {}, "czas odpowiedzi")),
          el("div", { class: "statystyka" }, el("strong", {}, String(sesja.najdluzszaSeria)), el("span", {}, "najdłuższa seria"))
        ),
        rekord ? el("p", { class: "ostrzezenie" }, "Nowy rekord na tym poziomie!") : null,
        powtorka.length > 0
          ? el("div", { class: "sekcja" }, el("p", { class: "cichy-tekst" }, "Do powtórzenia:"), el("div", { class: "do-powtorki" }, powtorka.map((n) => el("span", { class: "nuta-chip" }, n))))
          : null,
        el("div", { class: "rzad" }, przyciski)
      )
    );
    if (rekord || wynik === DLUGOSC_RUNDY) konfetti();
    kontener.querySelector("button").focus({ preventScroll: true });
    wstrzymajNagrody(false);
  }

  function zamknij() {
    zakoncz();
    if (opcje.naZamkniecie) opcje.naZamkniecie();
  }

  function zakoncz() {
    document.body.classList.remove("w-rundzie");
    wstrzymajNagrody(false);
    zatrzymajCzas();
    audio.ucisz();
    sprzatnij();
    sesja = null;
  }

  const klawisze = (e) => {
    if (e.key !== "Enter" || e.repeat || e.defaultPrevented) return;
    if (!kontener.isConnected || ekran !== "pytanie" || !sesja || !sesja.odpowiedziano) return;
    e.preventDefault();
    nastepnePytanie();
  };
  document.addEventListener("keydown", klawisze);
  sprzatnij = () => document.removeEventListener("keydown", klawisze);

  start();
  return { zakoncz };
}
