// Ćwiczenia z mikrofonem: „Zagraj nutę” (aplikacja pokazuje nutę i strunę) i „Echo” (aplikacja gra dźwięk,
// uczeń go powtarza). Mikrofon słucha gitary, egzaminator sprawdza wysokość.
// Punkty za trafienie przy pierwszej próbie; po pomyłce podpowiedź, co słychać, i można grać dalej.

import { el } from "../dom.js";
import * as audio from "../audio.js";
import * as postep from "../postep.js";
import * as mikrofon from "../mikrofon.js";
import { nasluchuj } from "../zdarzenia.js";
import { rysujPieciolinie } from "../pieciolinia.js";
import { zbudujGryf } from "../gryf.js";
import { ikona } from "../ikony.js";
import { rysujGryfka } from "../maskotka.js";
import { dzwiekUI } from "../dzwieki-ui.js";
import { plusPunkty, konfetti, pasekPostepu, wstrzymajNagrody } from "../ui.js";
import { POZIOMY } from "../trudnosc-rdzen.js";
import { mnoznikSerii } from "../postep-rdzen.js";
import { nutaPytania, odlicz } from "../quiz-rdzen.js";
import { nowyStanEgzaminatora, krokEgzaminatora, ignoruj, nowyStanStroju, krokStroju } from "../egzaminator-rdzen.js";
import { zadaniaGraj, zadaniaEcho, opisZadania, nowyStanZadania, krokZadania, limitGrania } from "../graj-rdzen.js";
import { odmiana } from "../odmiana.js";
import { pierscienCzasu, kropkiRundy } from "../quizy.js";

const DLUGOSC = 10;
const PO_TRAFIENIU_MS = 1300; // ręce są na gitarze: po trafieniu następne zadanie przychodzi samo
const PO_CZASIE_MS = 2600;
const ECHO_MS = 300;
const PRZERWA_PRZED_ECHEM_MS = 400;

export const CWICZENIA_MIKROFONU = {
  graj: {
    tytul: "Zagraj nutę",
    wstep: "Pokażę nutę i strunę, a Ty zagrasz ją na gitarze.",
    kafel: "Pokażę nutę i strunę, Ty ją zagrasz.",
    ikona: "mikrofon",
  },
  echo: {
    tytul: "Echo",
    wstep: "Zagram dźwięk, a Ty powtórzysz go na gitarze, na dowolnej strunie. Najlepiej w słuchawkach.",
    kafel: "Posłuchaj dźwięku i powtórz go na gitarze.",
    ikona: "ucho",
  },
};

function nazwaSlyszana(midi, dane) {
  const k = dane.klasy[((midi % 12) + 12) % 12];
  return k.nazwa_b ? `${k.nazwa}/${k.nazwa_b}` : k.nazwa;
}

// opcje: {rodzaj: "graj"|"echo", trudnosc, naZamkniecie()}; zwraca {zakoncz()}.
export function uruchomGraj(kontener, dane, opcje) {
  const trudnosc = opcje.trudnosc;
  const rodzaj = opcje.rodzaj === "echo" ? "echo" : "graj";
  const echo = rodzaj === "echo";
  const opisCwiczenia = CWICZENIA_MIKROFONU[rodzaj];
  const kolory = postep.profil().ustawienia.kolory ? POZIOMY[trudnosc].kolory : "brak";
  const limitMs = limitGrania(trudnosc) * 1000;
  let sesja = null;
  let odliczanie = null;
  let dalej = null;
  let przestanSluchac = () => {};
  let przestanMikrofon = () => {};

  function zatrzymaj() {
    clearInterval(odliczanie);
    odliczanie = null;
    clearTimeout(dalej);
    dalej = null;
  }

  function wstep(komunikat = null) {
    zatrzymaj();
    przestanSluchac();
    kontener.className = "quiz graj";
    const przycisk = el("button", { type: "button", class: "glowny duzy", onclick: async () => {
      przycisk.disabled = true;
      przycisk.lastChild.textContent = "Czekam na mikrofon…";
      const w = await mikrofon.wlacz();
      if (!kontener.isConnected) return;
      if (w.ok) start();
      else wstep(w.komunikat || "Mikrofon jest wyłączony.");
    } }, ikona("mikrofon"), el("span", {}, "Włącz mikrofon i zacznij"));
    kontener.replaceChildren(
      el(
        "section",
        { class: "podsumowanie wstep-cwiczenia" },
        rysujGryfka({ nastroj: komunikat ? "zacheta" : "radosc", rozmiar: 120 }),
        el("h2", {}, `${opisCwiczenia.tytul} `, el("span", { class: "znaczek-beta" }, "beta")),
        el("p", {}, `${opisCwiczenia.wstep} Słucham przez mikrofon: dźwięk zostaje w telefonie. Poziom ${POZIOMY[trudnosc].nazwa}, ${limitGrania(trudnosc)} s na dźwięk.`),
        el("ul", { class: "wskazowki" }, el("li", {}, "Graj jedną strunę naraz i daj jej wybrzmieć."), el("li", {}, "Najlepiej w cichym pokoju, telefon blisko gitary."), el("li", {}, el("a", { href: "#stroik" }, "Najpierw nastrój gitarę w Stroiku."))),
        komunikat ? el("p", { class: "ostrzezenie", role: "alert" }, komunikat) : null,
        el("div", { class: "rzad" }, przycisk, el("button", { type: "button", class: "duzy", onclick: zamknij }, "Wróć"))
      )
    );
    przycisk.focus({ preventScroll: true });
  }

  function start() {
    document.body.classList.add("w-rundzie");
    wstrzymajNagrody(true);
    sesja = {
      zadania: (echo ? zadaniaEcho : zadaniaGraj)(trudnosc, dane, Math.random, postep.wagaDla),
      nr: 0,
      wynik: 0,
      punkty: 0,
      seria: 0,
      najdluzszaSeria: 0,
      czas: 0,
      wyniki: [],
      egzaminator: nowyStanEgzaminatora(),
      stroj: nowyStanStroju(),
      podpowiedzStroju: false,
    };
    przestanSluchac();
    przestanSluchac = mikrofon.sluchaj(naPomiar);
    przestanMikrofon();
    przestanMikrofon = nasluchuj("mikrofon", (z) => {
      if (!z.aktywny && sesja && z.komunikat) {
        zakonczRunde();
        wstep(`${z.komunikat} Włącz mikrofon jeszcze raz.`);
      }
    });
    dzwiekUI("start");
    pokazZadanie();
  }

  let widok = null; // elementy bieżącego zadania

  function pokazZadanie() {
    zatrzymaj();
    audio.ucisz();
    const z = sesja.zadania[sesja.nr];
    const opis = opisZadania(z, trudnosc, dane);
    const miejsce = dane.miejsca.find((m) => m.struna === z.struna && m.prog === z.prog);
    const nuta = { ...nutaPytania({ ...z, rodzaj: "progi" }, dane), klasa: z.klasa };
    sesja.stan = nowyStanZadania();
    sesja.egzaminator = ignoruj(nowyStanEgzaminatora(), mikrofon.teraz() + 250);
    sesja.start = performance.now();

    const kropki = kropkiRundy(sesja.zadania.length, sesja.nr, sesja.wyniki);
    const licznik = el("span", { class: "chip chip-punkty liczby" }, ikona("gwiazda"), String(sesja.punkty));
    const czas = pierscienCzasu();
    const blokGryfu = el("div", { class: "gryf-ramka" });
    const gryf = zbudujGryf(blokGryfu, dane, {
      etykieta: `Gryf gitary, struna ${z.struna}`,
      zwarty: trudnosc !== "trudny" && typeof matchMedia === "function" && matchMedia("(max-width: 600px)").matches,
      progiZwarte: POZIOMY[trudnosc].maxProg <= 4 ? 4 : 5,
      kolory,
    });
    if (!echo) gryf.ograniczDoStruny(z.struna);
    gryf.zablokuj(true);
    const blokPieciolinii = el("div", { class: "blok-pieciolinii" }, rysujPieciolinie({ nuty: echo ? [] : [nuta], nazwa: opis.nazwa, bezNazwy: !opis.pokazNazwe, kolory }));
    const slysze = el("span", { class: "slysze-nuta" }, "–");
    const miernik = el("span", { class: "miernik-wypelnienie" });
    const informacja = el("div", { class: "informacja", role: "status", "aria-live": "polite" });
    const zagraj = () => {
      const s = audio.zagrajDzwiek(z.midi, dane.a4);
      sesja.egzaminator = ignoruj(sesja.egzaminator, mikrofon.teraz() + (s || 2) * 1000 + ECHO_MS);
      return (s || 2) * 1000;
    };
    const posluchaj = el("button", { type: "button", class: "duzy", onclick: zagraj }, ikona(echo ? "powtorka" : "glosnik"), echo ? "Jeszcze raz" : "Posłuchaj");
    const pomin = el("button", { type: "button", class: "duzy cichy", onclick: () => koniecCzasu() }, "Pomiń");

    widok = { z, opis, miejsce, nuta, gryf, czas, slysze, miernik, informacja, licznik, kropki, blokGryfu, blokPieciolinii };
    kontener.className = `quiz graj kolory-${kolory}`;
    kontener.replaceChildren(
      el(
        "div",
        { class: "quiz-gora" },
        el("button", { type: "button", class: "ikonowy cichy", "aria-label": "Zakończ ćwiczenie", onclick: zamknij }, ikona("zamknij")),
        kropki,
        el("div", { class: "licznik-quizu" }, el("span", { class: "znaczek-beta" }, "beta"), licznik)
      ),
      el("div", { class: "quiz-pytanie" }, el("h2", {}, opis.tekst), czas.element),
      el(
        "div",
        { class: "scena" },
        blokPieciolinii,
        blokGryfu
      ),
      el(
        "div",
        { class: "sluchanie", "aria-hidden": "true" },
        ikona("mikrofon"),
        el("span", { class: "miernik" }, miernik),
        el("span", { class: "cichy-tekst" }, "Słyszę:"),
        slysze
      ),
      informacja
    );
    informacja.replaceChildren(
      rysujGryfka({ nastroj: "mysli", rozmiar: 56 }),
      el("div", { class: "teksty" }, el("strong", {}, echo ? "Posłuchaj i powtórz" : "Twoja kolej"), el("span", {}, echo ? "Dowolna struna. Słucham…" : `Struna ${z.struna}. Słucham…`)),
      el("div", { class: "informacja-przyciski" }, posluchaj, pomin)
    );

    let zostalo = limitMs;
    czas.ustaw(zostalo, limitMs);
    // W Echu czas rusza, gdy dźwięk wybrzmi.
    let zwloka = 0;
    if (echo) zwloka = PRZERWA_PRZED_ECHEM_MS + zagrajPoChwili();
    function zagrajPoChwili() {
      sesja.egzaminator = ignoruj(sesja.egzaminator, mikrofon.teraz() + PRZERWA_PRZED_ECHEM_MS + 2000 + ECHO_MS);
      dalej = setTimeout(zagraj, PRZERWA_PRZED_ECHEM_MS);
      return 2000;
    }
    let ostatnio = performance.now();
    odliczanie = setInterval(() => {
      const teraz = performance.now();
      const widoczne = !document.hidden && kontener.isConnected;
      if (zwloka > 0) {
        zwloka = odlicz(zwloka, teraz - ostatnio, widoczne);
        ostatnio = teraz;
        return;
      }
      zostalo = odlicz(zostalo, teraz - ostatnio, widoczne);
      ostatnio = teraz;
      czas.ustaw(zostalo, limitMs);
      if (zostalo === 0) koniecCzasu();
    }, 100);
  }

  function naPomiar(pomiar) {
    if (!sesja || !widok || sesja.stan.zaliczone || odliczanie === null) return;
    widok.miernik.style.transform = `scaleX(${Math.min(1, pomiar.rms * 12).toFixed(3)})`;
    const w = krokEgzaminatora(sesja.egzaminator, pomiar, { a4: dane.a4 });
    sesja.egzaminator = w.stan;
    for (const zd of w.zdarzenia) {
      if (zd.typ !== "nuta") continue;
      widok.slysze.textContent = nazwaSlyszana(zd.midi, dane);
      ocen(zd);
      if (sesja.stan.zaliczone) break;
    }
  }

  function ocen(zdarzenie) {
    const { z, gryf, informacja, licznik, miejsce, blokGryfu } = widok;
    const w = krokZadania(sesja.stan, zdarzenie, z, trudnosc, dane);
    if (!w.wynik) return;
    sesja.stan = w.stan;
    const czasMs = performance.now() - sesja.start;
    let punkty = 0;
    if (w.wynik.zglos) {
      sesja.seria = w.wynik.zglos.dobrze ? sesja.seria + 1 : 0;
      sesja.najdluzszaSeria = Math.max(sesja.najdluzszaSeria, sesja.seria);
      punkty = postep.zglosOdpowiedz({ umiejetnosc: z.umiejetnosc, dobrze: w.wynik.zglos.dobrze, czasMs, trudnosc, seria: sesja.seria, zrodlo: "mikrofon" });
      sesja.punkty += punkty;
      licznik.lastChild.textContent = String(sesja.punkty);
    }
    if (w.wynik.dobrze) {
      zatrzymaj();
      sesja.czas += czasMs / 1000;
      const pierwsza = sesja.stan.proby === 1;
      if (pierwsza) sesja.wynik += 1;
      sesja.wyniki[sesja.nr] = pierwsza;
      const strojenie = krokStroju(sesja.stroj, w.wynik.centy);
      sesja.stroj = strojenie.stan;
      if (strojenie.podpowiedz) sesja.podpowiedzStroju = true;
      gryf.ustawKropke(miejsce, "dobrze", widok.opis.nazwa.length <= 3 ? widok.opis.nazwa : null);
      gryf.blysk(miejsce);
      odslon();
      dzwiekUI(pierwsza ? "dobrze" : "klik");
      if (punkty) plusPunkty(punkty, blokGryfu);
      informacja.className = "informacja dobrze";
      informacja.replaceChildren(
        rysujGryfka({ nastroj: "radosc", rozmiar: 56 }),
        el(
          "div",
          { class: "teksty" },
          el("strong", {}, pierwsza ? "Dobrze!" : "Jest!"),
          el("span", {}, pierwsza ? `+${punkty} pkt, ${widok.opis.nazwa}${echo ? "" : `, próg ${z.prog}`}` : `${widok.opis.nazwa}${echo ? "" : `, próg ${z.prog}`}. Punkty są za trafienie od razu.`)
        ),
        el("div", { class: "informacja-przyciski" }, sesja.podpowiedzStroju ? el("a", { href: "#stroik", class: "przycisk-a" }, ikona("stroik"), "Nastrój gitarę") : null)
      );
      dalej = setTimeout(nastepne, PO_TRAFIENIU_MS);
    } else {
      informacja.className = "informacja zle";
      informacja.querySelector(".teksty").replaceChildren(el("strong", {}, "Jeszcze nie"), el("span", {}, w.wynik.komunikat));
      dzwiekUI("zle");
    }
  }

  // Po trafieniu albo po czasie: nuta pojawia się na pięciolinii (w Echu była ukryta).
  function odslon() {
    if (!echo || !widok) return;
    widok.blokPieciolinii.replaceChildren(rysujPieciolinie({ nuty: [widok.nuta], nazwa: widok.opis.nazwa, kolory }));
  }

  function koniecCzasu() {
    if (!sesja || !widok || odliczanie === null) return;
    zatrzymaj();
    const { z, gryf, miejsce, informacja } = widok;
    if (!sesja.stan.zgloszone) {
      sesja.seria = 0;
      postep.zglosOdpowiedz({ umiejetnosc: z.umiejetnosc, dobrze: false, czasMs: limitMs, trudnosc, seria: 0, zrodlo: "mikrofon" });
    }
    sesja.wyniki[sesja.nr] = false;
    sesja.czas += limitMs / 1000;
    gryf.ustawKropke(miejsce, "neutralna", widok.opis.nazwa.length <= 3 ? widok.opis.nazwa : null);
    gryf.blysk(miejsce);
    odslon();
    audio.zagrajDzwiek(z.midi, dane.a4);
    informacja.className = "informacja zle";
    informacja.replaceChildren(
      rysujGryfka({ nastroj: "zacheta", rozmiar: 56 }),
      el("div", { class: "teksty" }, el("strong", {}, "Następnym razem"), el("span", {}, `To ${widok.opis.nazwa}: struna ${z.struna}, próg ${z.prog}.`)),
      el("div", { class: "informacja-przyciski" }, el("button", { type: "button", class: "glowny duzy", onclick: nastepne }, "Dalej"))
    );
    dalej = setTimeout(nastepne, PO_CZASIE_MS + 1500);
  }

  function nastepne() {
    if (!sesja) return;
    zatrzymaj();
    if (sesja.nr + 1 < sesja.zadania.length) {
      sesja.nr += 1;
      pokazZadanie();
    } else pokazKoniec();
  }

  function pokazKoniec() {
    zatrzymaj();
    przestanSluchac();
    mikrofon.wylacz();
    const { wynik, punkty, czas } = sesja;
    const { nagrody } = postep.zglosUkonczenie({ rodzaj: "gra", id: `${rodzaj}.${trudnosc}`, trudnosc, wynik, maks: DLUGOSC, czas: Math.round(czas), punkty });
    const rekord = nagrody.some((n) => n.rodzaj === "rekord" && !n.pierwszy);
    kontener.className = "quiz graj";
    kontener.replaceChildren(
      el(
        "section",
        { class: "podsumowanie", "aria-labelledby": "graj-koniec" },
        rysujGryfka({ nastroj: wynik === DLUGOSC ? "swieto" : wynik >= 7 ? "radosc" : "zacheta", rozmiar: 132 }),
        el("h2", { id: "graj-koniec" }, wynik === DLUGOSC ? "Wszystko od razu!" : wynik >= 7 ? "Pięknie zagrane!" : "Gitara już Cię zna. Jeszcze raz?"),
        el("p", { class: "wynik-duzy" }, `${wynik}/${DLUGOSC}`),
        pasekPostepu((100 * wynik) / DLUGOSC, "Trafione od razu"),
        el(
          "div",
          { class: "statystyki" },
          el("div", { class: "statystyka" }, el("strong", {}, `+${punkty}`), el("span", {}, odmiana(punkty, "punkt", "punkty", "punktów"))),
          el("div", { class: "statystyka" }, el("strong", {}, `${Math.round(czas)} s`), el("span", {}, "czas grania")),
          el("div", { class: "statystyka" }, el("strong", {}, String(sesja.najdluzszaSeria)), el("span", {}, "najdłuższa seria"))
        ),
        rekord ? el("p", { class: "ostrzezenie" }, "Nowy rekord na tym poziomie!") : null,
        sesja.podpowiedzStroju ? el("p", { class: "cichy-tekst" }, "Dźwięki były trochę obok. ", el("a", { href: "#stroik" }, "Nastrój gitarę w Stroiku.")) : null,
        el(
          "div",
          { class: "rzad" },
          el("button", { type: "button", class: "glowny duzy", onclick: () => wstep() }, ikona("powtorka"), "Jeszcze raz"),
          el("button", { type: "button", class: "duzy", onclick: zamknij }, "Gotowe")
        )
      )
    );
    if (rekord || wynik === DLUGOSC) konfetti();
    document.body.classList.remove("w-rundzie");
    wstrzymajNagrody(false);
    sesja = null;
    widok = null;
    kontener.querySelector("button").focus({ preventScroll: true });
  }

  function zakonczRunde() {
    zatrzymaj();
    przestanSluchac();
    przestanSluchac = () => {};
    przestanMikrofon();
    przestanMikrofon = () => {};
    audio.ucisz();
    sesja = null;
    widok = null;
    document.body.classList.remove("w-rundzie");
    wstrzymajNagrody(false);
  }

  function zamknij() {
    zakoncz();
    if (opcje.naZamkniecie) opcje.naZamkniecie();
  }

  function zakoncz() {
    zakonczRunde();
    mikrofon.wylacz();
  }

  wstep();
  return { zakoncz };
}
