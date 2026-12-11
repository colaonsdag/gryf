// „Ścieżka”: melodia na pięciolinii, uczeń gra ją nuta po nucie, kursor idzie dalej po trafieniu.
// Bez limitu czasu; punkty za nuty trafione od razu.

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
import { naglowekEkranu, plusPunkty, konfetti, pasekPostepu, wstrzymajNagrody, zestawZakladek, przyciskKafel } from "../ui.js";
import { zaplanujDopasowanie } from "../dopasuj.js";
import { POZIOMY, TRUDNOSCI } from "../trudnosc-rdzen.js";
import { nowyStanEgzaminatora, krokEgzaminatora, ignoruj, porownaj, trybDla } from "../egzaminator-rdzen.js";
import { odmiana } from "../odmiana.js";
import { MELODIE, melodia, miejsceNuty } from "../melodie.js";

const NUT_W_RZEDZIE = 8;
const ODSTEP_MELODII_S = 0.55;
const ECHO_MS = 300;

function nazwaKlasy(midi, dane) {
  const k = dane.klasy[((midi % 12) + 12) % 12];
  return k.nazwa_b ? `${k.nazwa}/${k.nazwa_b}` : k.nazwa;
}

// Zwraca {zakoncz()}; idz(cel) przechodzi do innego adresu.
export function pokazSciezke(element, dane, id, idz) {
  let przestan = [];
  let sesja = null;
  // Po zakończeniu (zmiana adresu) spóźniona odpowiedź mikrofonu niczego już nie rysuje.
  let zakonczone = false;

  function sprzatnij() {
    for (const f of przestan) f();
    przestan = [];
    audio.ucisz();
    sesja = null;
    document.body.classList.remove("w-rundzie");
    wstrzymajNagrody(false);
  }

  function zakoncz() {
    zakonczone = true;
    sprzatnij();
    mikrofon.wylacz();
  }

  const m = id ? melodia(id) : null;
  if (!m) lista();
  else wstep();

  // Melodie w zakładkach według poziomu: zawsze tylko kilka na ekranie.
  function lista() {
    const p = postep.profil();
    const zakladki = zestawZakladek({
      opcje: TRUDNOSCI.map((t, i) => ({ id: t, tekst: `${"★".repeat(i + 1)} ${POZIOMY[t].nazwa}` })),
      wartosc: p.ustawienia.trudnosc,
      etykieta: "Poziom melodii",
      naZmiane: () => zaplanujDopasowanie(true),
      panele: Object.fromEntries(
        TRUDNOSCI.map((t) => [
          t,
          [
            el(
              "div",
              { class: "siatka-wyboru jedna-kolumna" },
              MELODIE.filter((x) => x.poziom === t).map((x) => {
                const r = p.rekordy[`sciezka.${x.id}`];
                return przyciskKafel({
                  tytul: x.tytul,
                  opis: `${x.opis} ${x.nuty.length} ${odmiana(x.nuty.length, "nuta", "nuty", "nut")}.${r ? ` Rekord: ${r.wynik}/${x.nuty.length}.` : ""}`,
                  nazwaIkony: "nuta",
                  href: `#cwicz/sciezka/${x.id}`,
                  odcien: "graj",
                });
              })
            ),
          ],
        ])
      ),
    });
    element.replaceChildren(
      naglowekEkranu({ tytul: "Ścieżka", podtytul: "Wybierz melodię. Grasz nutę, kursor idzie dalej.", wstecz: "#cwicz/gitara" }),
      zakladki.przelacznik,
      ...zakladki.panele
    );
  }

  function wstep(komunikat = null) {
    sprzatnij();
    const przycisk = el("button", { type: "button", class: "glowny duzy", onclick: async () => {
      przycisk.disabled = true;
      const w = await mikrofon.wlacz();
      if (zakonczone) return;
      if (w.ok) start();
      else wstep(w.komunikat || "Mikrofon jest wyłączony.");
    } }, ikona("mikrofon"), "Włącz mikrofon i graj");
    element.replaceChildren(
      el(
        "div",
        { class: "quiz graj" },
        el(
          "section",
          { class: "podsumowanie wstep-cwiczenia" },
          rysujGryfka({ nastroj: komunikat ? "zacheta" : "radosc", rozmiar: 110 }),
          el("h2", {}, `${m.tytul} `, el("span", { class: "znaczek-beta" }, "beta")),
          el("p", {}, `${m.opis} ${m.nuty.length} ${odmiana(m.nuty.length, "nuta", "nuty", "nut")}, poziom ${POZIOMY[m.poziom].nazwa}. Graj nuty po kolei: po trafieniu kursor przejdzie dalej. Czas nie goni.`),
          rysujPieciolinie({ nuty: m.nuty.slice(0, NUT_W_RZEDZIE).map((midi) => nutaDla(midi)), bezNazwy: true }),
          komunikat ? el("p", { class: "ostrzezenie", role: "alert" }, komunikat) : null,
          el("div", { class: "rzad" }, przycisk, el("a", { href: "#cwicz/sciezka", class: "przycisk-a" }, "Inna melodia"))
        )
      )
    );
  }

  function nutaDla(midi) {
    const miejsce = miejsceNuty(midi, m.poziom, dane);
    const zapis = miejsce.pieciolinia;
    return { pozycja: zapis.pozycja, znak: zapis.znak, klasa: miejsce.klasa };
  }

  function start() {
    document.body.classList.add("w-rundzie");
    wstrzymajNagrody(true);
    const kolory = postep.profil().ustawienia.kolory ? POZIOMY[m.poziom].kolory : "brak";
    sesja = {
      nr: 0,
      wyniki: [],
      zgloszone: false,
      punkty: 0,
      seria: 0,
      start: performance.now(),
      egzaminator: nowyStanEgzaminatora(),
      kolory,
    };
    przestan.push(mikrofon.sluchaj(naPomiar));
    przestan.push(
      nasluchuj("mikrofon", (z) => {
        if (!z.aktywny && sesja && z.komunikat) wstep(`${z.komunikat} Włącz mikrofon jeszcze raz.`);
      })
    );
    dzwiekUI("start");
    rysuj();
  }

  let widok = null;

  function rysuj() {
    const { nr, kolory } = sesja;
    const rzad = Math.floor(nr / NUT_W_RZEDZIE);
    const od = rzad * NUT_W_RZEDZIE;
    const nuty = m.nuty.slice(od, od + NUT_W_RZEDZIE).map((midi, i) => {
      const n = nutaDla(midi);
      const k = od + i;
      // Kolor mówi tylko o drodze: zagrane (zielone / szare po pomyłce), bieżąca (złota), reszta czarna.
      if (k < nr) n.kolor = sesja.wyniki[k] ? "var(--dobrze)" : "var(--cichy)";
      else if (k === nr) n.kolor = "var(--zloto)";
      return n;
    });
    const biezacy = m.nuty[nr];
    const miejsce = miejsceNuty(biezacy, m.poziom, dane);
    const nazwa = nazwaKlasy(biezacy, dane);
    const blokGryfu = el("div", { class: "gryf-ramka" });
    const gryf = zbudujGryf(blokGryfu, dane, { etykieta: "Gryf gitary", zwarty: m.poziom !== "trudny" && matchMedia("(max-width: 600px)").matches, progiZwarte: POZIOMY[m.poziom].maxProg <= 4 ? 4 : 5, kolory });
    gryf.zablokuj(true);
    if (m.poziom !== "trudny") gryf.ustawKropke(miejsce, "neutralna", m.poziom === "latwy" ? nazwaKlasy(biezacy, dane).split("/")[0] : null);
    const licznik = el("span", { class: "chip chip-punkty liczby" }, ikona("gwiazda"), String(sesja.punkty));
    const slysze = el("span", { class: "slysze-nuta" }, "–");
    const miernik = el("span", { class: "miernik-wypelnienie" });
    const informacja = el(
      "div",
      { class: "informacja", role: "status", "aria-live": "polite" },
      rysujGryfka({ nastroj: "mysli", rozmiar: 56 }),
      el("div", { class: "teksty" }, el("strong", {}, `Nuta ${nr + 1} z ${m.nuty.length}`), el("span", {}, m.poziom === "latwy" ? `${nazwa}, struna ${miejsce.struna}, próg ${miejsce.prog}` : "Zagraj złotą nutę.")),
      el("div", { class: "informacja-przyciski" }, el("button", { type: "button", class: "duzy", onclick: posluchajMelodii }, ikona("glosnik"), "Posłuchaj"))
    );
    widok = { slysze, miernik, informacja, licznik, blokGryfu, gryf, miejsce };
    element.replaceChildren(
      el(
        "div",
        { class: `quiz graj sciezka kolory-${kolory}` },
        el(
          "div",
          { class: "quiz-gora" },
          el("button", { type: "button", class: "ikonowy cichy", "aria-label": "Zakończ melodię", onclick: () => { zakoncz(); idz("cwicz/sciezka"); } }, ikona("zamknij")),
          pasekPostepu((100 * nr) / m.nuty.length, "Postęp melodii"),
          el("div", { class: "licznik-quizu" }, el("span", { class: "znaczek-beta" }, "beta"), licznik)
        ),
        el("div", { class: "quiz-pytanie" }, el("h2", {}, m.tytul)),
        el("div", { class: "scena" }, el("div", { class: "blok-pieciolinii" }, rysujPieciolinie({ nuty, bezNazwy: true, kolory: "brak" })), blokGryfu),
        el("div", { class: "sluchanie", "aria-hidden": "true" }, ikona("mikrofon"), el("span", { class: "miernik" }, miernik), el("span", { class: "cichy-tekst" }, "Słyszę:"), slysze),
        informacja
      )
    );
  }

  function posluchajMelodii() {
    if (!sesja) return;
    audio.ucisz();
    const t0 = audio.teraz() + 0.1;
    const reszta = m.nuty.slice(sesja.nr, sesja.nr + NUT_W_RZEDZIE);
    reszta.forEach((midi, i) => audio.zagrajDzwiek(midi, dane.a4, t0 + i * ODSTEP_MELODII_S));
    sesja.egzaminator = ignoruj(sesja.egzaminator, mikrofon.teraz() + (reszta.length * ODSTEP_MELODII_S + 2) * 1000 + ECHO_MS);
  }

  function naPomiar(pomiar) {
    if (!sesja || !widok) return;
    widok.miernik.style.transform = `scaleX(${Math.min(1, pomiar.rms * 12).toFixed(3)})`;
    const w = krokEgzaminatora(sesja.egzaminator, pomiar, { a4: dane.a4 });
    sesja.egzaminator = w.stan;
    for (const z of w.zdarzenia) if (z.typ === "nuta" && sesja) ocen(z);
  }

  function ocen(zd) {
    const cel = m.nuty[sesja.nr];
    widok.slysze.textContent = nazwaKlasy(zd.midi, dane);
    const dobrze = porownaj(zd.midi, cel, trybDla(m.poziom));
    const miejsce = widok.miejsce;
    const umiejetnosc = `nuta:${miejsce.pieciolinia.pozycja}:${miejsce.pieciolinia.znak || "-"}`;
    let punkty = 0;
    if (!sesja.zgloszone) {
      sesja.zgloszone = true;
      sesja.seria = dobrze ? sesja.seria + 1 : 0;
      punkty = postep.zglosOdpowiedz({ umiejetnosc, dobrze, czasMs: 4000, trudnosc: m.poziom, seria: sesja.seria, zrodlo: "mikrofon" });
      sesja.punkty += punkty;
      sesja.wyniki[sesja.nr] = dobrze;
    }
    if (!dobrze) {
      dzwiekUI("zle");
      const roznica = zd.midi - cel;
      const tekst = roznica % 12 === 0 ? `Dobra nazwa, ale o ${Math.abs(roznica) === 12 ? "oktawę" : "kilka oktaw"} ${roznica < 0 ? "niżej" : "wyżej"}.` : `Słychać ${nazwaKlasy(zd.midi, dane)}. Szukamy ${nazwaKlasy(cel, dane)}.`;
      widok.informacja.className = "informacja zle";
      widok.informacja.querySelector(".teksty").replaceChildren(el("strong", {}, "Jeszcze nie"), el("span", {}, tekst));
      return;
    }
    widok.gryf.ustawKropke(miejsce, "dobrze");
    widok.gryf.blysk(miejsce);
    if (punkty) plusPunkty(punkty, widok.blokGryfu);
    dzwiekUI(sesja.wyniki[sesja.nr] ? "dobrze" : "klik");
    sesja.nr += 1;
    sesja.zgloszone = false;
    if (sesja.nr >= m.nuty.length) koniec();
    else rysuj();
  }

  function koniec() {
    const wynik = sesja.wyniki.filter(Boolean).length;
    const maks = m.nuty.length;
    const czas = Math.round((performance.now() - sesja.start) / 1000);
    const punkty = sesja.punkty;
    for (const f of przestan) f();
    przestan = [];
    mikrofon.wylacz();
    const { nagrody } = postep.zglosUkonczenie({ rodzaj: "gra", id: `sciezka.${m.id}`, trudnosc: m.poziom, wynik, maks, czas, punkty });
    const rekord = nagrody.some((n) => n.rodzaj === "rekord" && !n.pierwszy);
    sesja = null;
    widok = null;
    element.replaceChildren(
      el(
        "div",
        { class: "quiz graj" },
        el(
          "section",
          { class: "podsumowanie", "aria-labelledby": "sciezka-koniec" },
          rysujGryfka({ nastroj: wynik === maks ? "swieto" : "radosc", rozmiar: 132 }),
          el("h2", { id: "sciezka-koniec" }, wynik === maks ? "Zagrane bez pomyłki!" : `${m.tytul}: zagrane!`),
          el("p", { class: "wynik-duzy" }, `${wynik}/${maks}`),
          pasekPostepu((100 * wynik) / maks, "Nuty trafione od razu"),
          el(
            "div",
            { class: "statystyki" },
            el("div", { class: "statystyka" }, el("strong", {}, `+${punkty}`), el("span", {}, odmiana(punkty, "punkt", "punkty", "punktów"))),
            el("div", { class: "statystyka" }, el("strong", {}, `${czas} s`), el("span", {}, "czas grania")),
            el("div", { class: "statystyka" }, el("strong", {}, String(maks)), el("span", {}, "nut w melodii"))
          ),
          rekord ? el("p", { class: "ostrzezenie" }, "Nowy rekord tej melodii!") : null,
          el(
            "div",
            { class: "rzad" },
            el("button", { type: "button", class: "glowny duzy", onclick: () => wstep() }, ikona("powtorka"), "Jeszcze raz"),
            el("a", { href: "#cwicz/sciezka", class: "przycisk-a" }, "Inna melodia")
          )
        )
      )
    );
    if (rekord || wynik === maks) konfetti();
    document.body.classList.remove("w-rundzie");
    wstrzymajNagrody(false);
  }

  return { zakoncz };
}
