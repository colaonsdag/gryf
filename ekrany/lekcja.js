// Akademia: przebieg jednej lekcji (kroki z paskiem postępu) i Boss rozdziału (10 pytań na czas).
// Nic nie robi przy imporcie.

import { el } from "../dom.js";
import * as audio from "../audio.js";
import * as postep from "../postep.js";
import { ikona } from "../ikony.js";
import { rysujGryfka } from "../maskotka.js";
import { dzwiekUI } from "../dzwieki-ui.js";
import { plusPunkty, konfetti, pasekPostepu, wstrzymajNagrody } from "../ui.js";
import { POZIOMY } from "../trudnosc-rdzen.js";
import { limitCzasu, odlicz } from "../quiz-rdzen.js";
import { kluczPytania, losujBossa, gwiazdki as ileGwiazdek, PROG_ZALICZENIA } from "../akademia-rdzen.js";
import { pierscienCzasu, kropkiRundy } from "../quizy.js";
import { odmiana } from "../odmiana.js";
import { ilustracja, pokaz, pokazPytanie } from "./pytanie-akademii.js";

const OPOZNIENIE_SLUCHU_MS = 1200; // w pytaniu ze słuchu czas rusza, gdy dźwięk już wybrzmiał

// Wspólne dla lekcji i Bossa: tryb pełnoekranowy i wstrzymane okienka nagród na czas pracy.
function wejdzWSkupienie() {
  document.body.classList.add("w-rundzie");
  wstrzymajNagrody(true);
}

function wyjdzZeSkupienia() {
  document.body.classList.remove("w-rundzie");
  wstrzymajNagrody(false);
  audio.ucisz();
}

export function rzadGwiazdek(ile, etykieta = `${ile} z 3 gwiazdek`) {
  return el(
    "span",
    { class: "gwiazdki", role: "img", "aria-label": etykieta },
    [0, 1, 2].map((i) => el("span", { class: i < ile ? "pelna" : "pusta" }, ikona("gwiazda")))
  );
}

// opcje: {rozdzial, lekcja, dalej(): {href, tekst} | null, naZamkniecie()}
export function uruchomLekcje(kontener, dane, opcje) {
  const { rozdzial, lekcja } = opcje;
  const trudnosc = postep.profil().ustawienia.trudnosc;
  const kroki = lekcja.kroki;
  let nr = 0;
  let nrPytania = 0;
  let punkty = 0;
  let seria = 0;
  let dobre = 0;
  let pytan = 0;
  let biezacy = null; // pokaz albo pytanie w toku: {zatrzymaj|zakoncz}
  let start = performance.now();

  const pasek = el("div", { class: "lekcja-pasek" });
  const tytulKroku = el("span", { class: "lekcja-licznik" });
  const gora = el(
    "div",
    { class: "lekcja-gora" },
    el("button", { type: "button", class: "ikonowy cichy", "aria-label": "Zakończ lekcję", onclick: zamknij }, ikona("zamknij")),
    pasek,
    tytulKroku
  );
  const tresc = el("div", { class: "lekcja-tresc" });
  const dalej = el("button", { type: "button", class: "glowny duzy przycisk-dalej", onclick: naprzod }, "Dalej", ikona("dalej"));
  const dol = el("div", { class: "lekcja-dol" }, dalej);

  function zatrzymajBiezacy() {
    if (biezacy) (biezacy.zatrzymaj || biezacy.zakoncz)();
    biezacy = null;
  }

  function odswiezPasek() {
    const zrobione = nr + (kroki[nr] && kroki[nr].typ === "test" ? nrPytania / kroki[nr].pytania.length : 0);
    pasek.replaceChildren(pasekPostepu((100 * zrobione) / kroki.length, "Postęp lekcji"));
    tytulKroku.textContent = `${Math.min(nr + 1, kroki.length)}/${kroki.length}`;
  }

  function pokazKrok() {
    zatrzymajBiezacy();
    odswiezPasek();
    const k = kroki[nr];
    dalej.disabled = false;
    dalej.replaceChildren(nr + 1 < kroki.length || (k.typ === "test" && nrPytania + 1 < k.pytania.length) ? "Dalej" : "Zakończ", ikona("dalej"));
    tresc.className = `lekcja-tresc krok-${k.typ}`;
    if (k.typ === "wyjasnienie" || k.typ === "pokaz") {
      const akapity = k.tekst.map((t) => el("p", {}, t));
      let rysunek = ilustracja(k.ilustracja, dane);
      let powtorz = null;
      if (k.typ === "pokaz") {
        const p = pokaz(k.animacja, dane);
        biezacy = p;
        rysunek = p.element;
        powtorz = el("button", { type: "button", class: "przycisk-cichy", onclick: () => p.graj() }, ikona("powtorka"), "Pokaż jeszcze raz");
        p.graj();
      }
      const odnosnik = k.odnosnik ? el("a", { class: "przycisk-a przycisk-odnosnik", href: k.odnosnik.adres }, ikona("gitara"), k.odnosnik.tekst) : null;
      tresc.replaceChildren(
        el("article", { class: "karta-kroku" }, el("h2", {}, k.tytul), ...akapity, rysunek ? el("div", { class: "ilustracja-kroku" }, rysunek) : null, powtorz, odnosnik)
      );
      dalej.focus({ preventScroll: true });
      return;
    }
    // Zadanie: „Spróbuj” (jedno pytanie) albo „Sprawdzian” (kilka po kolei).
    const p = k.typ === "test" ? k.pytania[nrPytania] : k.pytanie;
    dalej.disabled = true;
    const etykieta =
      k.typ === "test"
        ? el("span", { class: "znaczek-kroku sprawdzian" }, `Sprawdzian ${nrPytania + 1}/${k.pytania.length}`)
        : el("span", { class: "znaczek-kroku" }, "Spróbuj");
    const miejsce = el("div", { class: "pytanie-akademii" });
    tresc.replaceChildren(etykieta, miejsce);
    const t0 = performance.now();
    biezacy = pokazPytanie(miejsce, p, {
      dane,
      znaki: Boolean(rozdzial.znaki),
      nr: dobre,
      naOdpowiedz(odp, dobrze, zrodlo) {
        pytan += 1;
        if (dobrze) dobre += 1;
        seria = dobrze ? seria + 1 : 0;
        const zdobyte = postep.zglosOdpowiedz({
          umiejetnosc: kluczPytania(p, odp, dane),
          dobrze,
          czasMs: performance.now() - t0,
          trudnosc,
          seria,
          zrodlo: "lekcja",
        });
        punkty += zdobyte;
        dzwiekUI(dobrze ? "dobrze" : "zle");
        if (dobrze && zdobyte) plusPunkty(zdobyte, zrodlo || dalej);
        dalej.disabled = false;
        dalej.focus({ preventScroll: true });
      },
    });
  }

  function naprzod() {
    if (dalej.disabled) return;
    const k = kroki[nr];
    if (k.typ === "test" && nrPytania + 1 < k.pytania.length) {
      nrPytania += 1;
      pokazKrok();
      return;
    }
    nr += 1;
    nrPytania = 0;
    if (nr < kroki.length) pokazKrok();
    else pokazKoniec();
  }

  function pokazKoniec() {
    zatrzymajBiezacy();
    const czas = Math.round((performance.now() - start) / 1000);
    const { premia } = postep.zglosUkonczenie({ rodzaj: "lekcja", id: lekcja.id, trudnosc, wynik: dobre, maks: pytan, czas, punkty });
    const cel = opcje.dalej();
    kontener.replaceChildren(
      el(
        "section",
        { class: "podsumowanie", "aria-labelledby": "lekcja-koniec" },
        rysujGryfka({ nastroj: "swieto", rozmiar: 132 }),
        el("p", { class: "cichy-tekst" }, `Rozdział ${rozdzial.numer}: ${rozdzial.tytul}`),
        el("h2", { id: "lekcja-koniec" }, `Lekcja „${lekcja.tytul}” ukończona!`),
        el(
          "div",
          { class: "statystyki" },
          el("div", { class: "statystyka" }, el("strong", {}, `+${punkty + premia}`), el("span", {}, `${odmiana(punkty + premia, "punkt", "punkty", "punktów")}${premia ? `, ${premia} za ukończenie` : ""}`)),
          el("div", { class: "statystyka" }, el("strong", {}, `${dobre}/${pytan}`), el("span", {}, "dobre odpowiedzi"))
        ),
        el(
          "div",
          { class: "rzad" },
          cel ? el("a", { class: "przycisk-a przycisk-glowny duzy", href: cel.href }, cel.boss ? ikona("korona") : ikona("dalej"), cel.tekst) : null,
          el("a", { class: "przycisk-a duzy", href: `#akademia/${rozdzial.id}` }, `Rozdział ${rozdzial.numer}`)
        )
      )
    );
    if (premia) konfetti();
    dzwiekUI("start");
    const pierwszy = kontener.querySelector("a");
    if (pierwszy) pierwszy.focus({ preventScroll: true });
    wyjdzZeSkupienia();
  }

  function zamknij() {
    zakoncz();
    opcje.naZamkniecie();
  }

  function zakoncz() {
    zatrzymajBiezacy();
    wyjdzZeSkupienia();
    document.removeEventListener("keydown", klawisze);
  }

  const klawisze = (e) => {
    if (e.key !== "Enter" || e.repeat || e.defaultPrevented || !kontener.isConnected || dalej.disabled || !dalej.isConnected) return;
    if (document.activeElement && document.activeElement !== document.body && document.activeElement !== dalej) return;
    e.preventDefault();
    naprzod();
  };
  document.addEventListener("keydown", klawisze);

  wejdzWSkupienie();
  kontener.className = "lekcja";
  kontener.replaceChildren(gora, tresc, dol);
  start = performance.now();
  pokazKrok();
  return { zakoncz };
}

// Czas na pytanie w Bossie: limit poziomu, a pytania z tekstem do przeczytania dostają podwójny czas.
export function czasPytaniaBossa(p, trudnosc) {
  return limitCzasu(trudnosc) * (p.typ === "wybor" ? 2 : 1) * 1000;
}

// opcje: {rozdzial, nastepny: {href, tekst} | null, naZamkniecie()}
export function uruchomBossa(kontener, dane, opcje) {
  const { rozdzial } = opcje;
  const trudnosc = postep.profil().ustawienia.trudnosc;
  let sesja = null;
  let odliczanie = null;
  let biezace = null;

  function zatrzymajCzas() {
    clearInterval(odliczanie);
    odliczanie = null;
  }

  function pokazWstep() {
    const rekord = postep.profil().akademia.bossy[rozdzial.id];
    kontener.className = "lekcja";
    kontener.replaceChildren(
      el(
        "section",
        { class: "podsumowanie wstep-bossa", "aria-labelledby": "boss-tytul" },
        el("span", { class: "korona-bossa" }, ikona("korona")),
        el("p", { class: "cichy-tekst" }, `Rozdział ${rozdzial.numer}: ${rozdzial.tytul}`),
        el("h2", { id: "boss-tytul" }, "Boss rozdziału"),
        el("p", {}, `10 pytań ze wszystkich lekcji rozdziału. Poziom ${POZIOMY[trudnosc].nazwa}: ${limitCzasu(trudnosc)} s na odpowiedź, dwa razy więcej na pytania do przeczytania.`),
        el("p", {}, `${PROG_ZALICZENIA}% dobrych odpowiedzi daje gwiazdkę i otwiera następny rozdział. 85% to dwie gwiazdki, bezbłędnie trzy.`),
        rekord ? el("div", { class: "rekord-bossa" }, rzadGwiazdek(rekord.gwiazdki), el("span", {}, `Najlepszy wynik: ${rekord.procent}%`)) : null,
        el(
          "div",
          { class: "rzad" },
          el("button", { type: "button", class: "glowny duzy", onclick: start }, ikona("graj"), "Zaczynamy"),
          el("a", { class: "przycisk-a duzy", href: `#akademia/${rozdzial.id}` }, `Rozdział ${rozdzial.numer}`)
        )
      )
    );
    kontener.querySelector("button").focus({ preventScroll: true });
  }

  function start() {
    wejdzWSkupienie();
    dzwiekUI("start");
    sesja = { pytania: losujBossa(rozdzial.boss.pula, Math.random), nr: 0, wynik: 0, punkty: 0, seria: 0, wyniki: [], czas: 0 };
    pokazPytanieBossa();
  }

  function pokazPytanieBossa() {
    zatrzymajCzas();
    if (biezace) biezace.zakoncz();
    const p = sesja.pytania[sesja.nr];
    const limitMs = czasPytaniaBossa(p, trudnosc);
    const czas = pierscienCzasu();
    const licznik = el("span", { class: "chip chip-punkty liczby" }, ikona("gwiazda"), String(sesja.punkty));
    const gora = el(
      "div",
      { class: "quiz-gora" },
      el("button", { type: "button", class: "ikonowy cichy", "aria-label": "Zakończ walkę z Bossem", onclick: zamknij }, ikona("zamknij")),
      kropkiRundy(sesja.pytania.length, sesja.nr, sesja.wyniki),
      el("div", { class: "licznik-quizu" }, licznik)
    );
    const miejsce = el("div", { class: "pytanie-akademii" });
    const dalej = el("button", { type: "button", class: "glowny duzy", onclick: nastepne }, sesja.nr + 1 < sesja.pytania.length ? "Dalej" : "Wynik");
    kontener.className = "lekcja boss";
    kontener.replaceChildren(gora, miejsce);
    let zostalo = limitMs;
    czas.ustaw(zostalo, limitMs);
    const t0 = performance.now();
    biezace = pokazPytanie(miejsce, p, {
      dane,
      znaki: Boolean(rozdzial.znaki),
      nr: sesja.wynik,
      czas: czas.element,
      dalej,
      podpowiedz: `Boss: pytanie ${sesja.nr + 1} z ${sesja.pytania.length}`,
      naOdpowiedz(odp, dobrze, zrodlo) {
        zatrzymajCzas();
        sesja.czas += (limitMs - zostalo) / 1000;
        sesja.wyniki.push(dobrze);
        if (dobrze) sesja.wynik += 1;
        sesja.seria = dobrze ? sesja.seria + 1 : 0;
        const zdobyte = postep.zglosOdpowiedz({ umiejetnosc: kluczPytania(p, odp, dane), dobrze, czasMs: performance.now() - t0, trudnosc, seria: sesja.seria, zrodlo: "boss" });
        sesja.punkty += zdobyte;
        licznik.lastChild.textContent = String(sesja.punkty);
        const kropki = gora.querySelector(".kropki-rundy");
        kropki.children[sesja.nr].className = dobrze ? "dobrze" : "zle";
        dzwiekUI(dobrze ? "dobrze" : "zle");
        if (dobrze && zdobyte) plusPunkty(zdobyte, zrodlo || licznik);
        dalej.focus({ preventScroll: true });
      },
    });
    let zwloka = p.typ === "dzwiek" ? OPOZNIENIE_SLUCHU_MS : 0;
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
      if (zostalo === 0) biezace.odpowiedz(null);
    }, 100);
  }

  function nastepne() {
    if (!sesja || sesja.wyniki.length <= sesja.nr) return;
    if (sesja.nr + 1 < sesja.pytania.length) {
      sesja.nr += 1;
      pokazPytanieBossa();
    } else pokazKoniec();
  }

  function pokazKoniec() {
    zatrzymajCzas();
    if (biezace) biezace.zakoncz();
    biezace = null;
    const maks = sesja.pytania.length;
    const { wynik, punkty } = sesja;
    const procent = Math.round((100 * wynik) / maks);
    const zdobyte = ileGwiazdek(procent);
    const przed = postep.profil().akademia.bossy[rozdzial.id];
    const byloZaliczone = Boolean(przed && przed.procent >= PROG_ZALICZENIA);
    const { premia } = postep.zglosUkonczenie({ rodzaj: "boss", id: rozdzial.id, trudnosc, wynik, maks, czas: Math.round(sesja.czas), punkty, gwiazdki: zdobyte });
    const zaliczony = procent >= PROG_ZALICZENIA;
    const naglowek = procent === 100 ? "Boss pokonany bez jednego błędu!" : zaliczony ? "Boss pokonany!" : "Tym razem Boss wygrał";
    const opis = zaliczony
      ? byloZaliczone || !opcje.nastepny
        ? "Brawo! Każda powtórka utrwala to, czego się uczysz."
        : "Następny rozdział jest otwarty."
      : `Potrzeba ${PROG_ZALICZENIA}%. Powtórz lekcje tego rozdziału i spróbuj jeszcze raz.`;
    kontener.className = "lekcja";
    kontener.replaceChildren(
      el(
        "section",
        { class: "podsumowanie", "aria-labelledby": "boss-koniec" },
        rysujGryfka({ nastroj: procent === 100 ? "swieto" : zaliczony ? "radosc" : "zacheta", rozmiar: 132 }),
        el("h2", { id: "boss-koniec" }, naglowek),
        rzadGwiazdek(zdobyte, `Zdobyte gwiazdki: ${zdobyte} z 3`),
        el("p", { class: "wynik-duzy" }, `${procent}%`),
        el("p", {}, opis),
        el(
          "div",
          { class: "statystyki" },
          el("div", { class: "statystyka" }, el("strong", {}, `${wynik}/${maks}`), el("span", {}, "dobre odpowiedzi")),
          el("div", { class: "statystyka" }, el("strong", {}, `+${punkty + premia}`), el("span", {}, `${odmiana(punkty + premia, "punkt", "punkty", "punktów")}${premia ? `, ${premia} za gwiazdki` : ""}`))
        ),
        el(
          "div",
          { class: "rzad" },
          zaliczony && opcje.nastepny ? el("a", { class: "przycisk-a przycisk-glowny duzy", href: opcje.nastepny.href }, ikona("dalej"), opcje.nastepny.tekst) : null,
          el("button", { type: "button", class: zaliczony && opcje.nastepny ? "duzy" : "glowny duzy", onclick: start }, ikona("powtorka"), "Jeszcze raz"),
          el("a", { class: "przycisk-a duzy", href: `#akademia/${rozdzial.id}` }, `Rozdział ${rozdzial.numer}`)
        )
      )
    );
    if (zaliczony) konfetti();
    const pierwszy = kontener.querySelector("a, button");
    if (pierwszy) pierwszy.focus({ preventScroll: true });
    wyjdzZeSkupienia();
    sesja = null;
  }

  function zamknij() {
    zakoncz();
    opcje.naZamkniecie();
  }

  function zakoncz() {
    zatrzymajCzas();
    if (biezace) biezace.zakoncz();
    biezace = null;
    sesja = null;
    wyjdzZeSkupienia();
  }

  pokazWstep();
  return { zakoncz };
}
