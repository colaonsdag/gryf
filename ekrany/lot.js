// „Nuty w locie”: nuty płyną po pięciolinii w stronę klucza, uczeń nazywa tę najbliżej klucza
// przyciskiem albo grając ją na gitarze. Trzy życia, tempo rośnie co 5 trafień. Rysowane na <canvas>.

import { el } from "../dom.js";
import * as audio from "../audio.js";
import * as postep from "../postep.js";
import * as mikrofon from "../mikrofon.js";
import { ikona } from "../ikony.js";
import { rysujGryfka } from "../maskotka.js";
import { dzwiekUI } from "../dzwieki-ui.js";
import { plusPunkty, konfetti, wstrzymajNagrody, ruchOgraniczony } from "../ui.js";
import { POZIOMY } from "../trudnosc-rdzen.js";
import { losujRunde, kluczUmiejetnosci, nutaPytania, nazwaDzwieku, przyciskiKlas, sprawdz } from "../quiz-rdzen.js";
import { liniePomocnicze, ySrodka } from "../pieciolinia-rdzen.js";
import { KLUCZ, KRZYZYK, BEMOL, GLOWKA } from "../znaki.js";
import { nowyStanEgzaminatora, krokEgzaminatora, porownaj, trybDla } from "../egzaminator-rdzen.js";
import { ZYCIA, nowyLot, krokLotu, odpowiedzLotu, pierwsza } from "../lot-rdzen.js";
import { nasluchuj } from "../zdarzenia.js";
import { odmiana } from "../odmiana.js";

export const idRekorduLotu = (trudnosc) => `lot.${trudnosc}`;
const WYSOKOSC = 210; // px CSS
const SKALA = 1.55; // jednostki znaków (odstęp linii 10) na piksele CSS
const START_X = 0.98; // nuta startuje przy prawym brzegu
const KROKI_BEZ_RUCHU = 8; // przy ograniczonym ruchu nuta przeskakuje o 1/8 drogi

const sciezki = typeof Path2D === "function" ? { klucz: new Path2D(KLUCZ.d), krzyzyk: new Path2D(KRZYZYK.d), bemol: new Path2D(BEMOL.d), glowka: new Path2D(GLOWKA.d) } : null;

function kolor(nazwa) {
  return getComputedStyle(document.documentElement).getPropertyValue(nazwa).trim() || "#17213a";
}

// opcje: {trudnosc, naZamkniecie()}
export function uruchomLot(kontener, dane, opcje) {
  const trudnosc = opcje.trudnosc;
  let stan = null;
  let ramka = null;
  let ostatnio = 0;
  let punkty = 0;
  let zMikrofonem = false;
  let przestanSluchac = null;
  let egzaminator = null;
  let efekty = []; // krótkie błyski po trafieniu i ucieczce: {x, y, kolor, od, tekst}
  let widok = null;
  let przestanMikrofon = null;
  // Każde zatrzymanie unieważnia start, który jeszcze czeka na zgodę na mikrofon (podwójne stuknięcie, zamknięcie).
  let pokolenie = 0;

  function zatrzymaj() {
    pokolenie += 1;
    if (ramka) cancelAnimationFrame(ramka);
    ramka = null;
    if (przestanSluchac) przestanSluchac();
    przestanSluchac = null;
    if (przestanMikrofon) przestanMikrofon();
    przestanMikrofon = null;
    mikrofon.wylacz();
  }

  // Utrata mikrofonu w trakcie gry: przerwanie bez zapisu wyniku, z wyjaśnieniem.
  function przerwij(komunikat) {
    if (!stan) return;
    zatrzymaj();
    audio.ucisz();
    stan = null;
    document.body.classList.remove("w-rundzie");
    wstrzymajNagrody(false);
    pokazWstep(komunikat);
  }

  function pokazWstep(komunikat = null) {
    zatrzymaj();
    const r = postep.profil().rekordy[idRekorduLotu(trudnosc)];
    const przelacznik = el("input", { type: "checkbox", id: "lot-mikrofon" });
    przelacznik.checked = zMikrofonem;
    kontener.className = "quiz lot";
    kontener.replaceChildren(
      el(
        "section",
        { class: "podsumowanie wstep-gry", "aria-labelledby": "lot-tytul" },
        el("span", { class: "znak-gry" }, ikona("nuta")),
        el("h2", { id: "lot-tytul" }, "Nuty w locie"),
        el("p", {}, "Nuty płyną po pięciolinii w stronę klucza. Nazwij tę, która jest najbliżej klucza, zanim do niego doleci."),
        el("p", {}, `Masz ${ZYCIA} ${odmiana(ZYCIA, "życie", "życia", "żyć")}. Co 5 trafień nuty lecą szybciej. Zła odpowiedź popycha nutę bliżej klucza.`),
        el("label", { class: "przelacznik", for: "lot-mikrofon" }, przelacznik, " Odpowiadam, grając na gitarze (mikrofon, wersja beta)"),
        komunikat ? el("p", { class: "ostrzezenie", role: "alert" }, komunikat) : null,
        r ? el("p", { class: "rekord" }, `Twój rekord na tym poziomie: ${r.wynik} ${odmiana(r.wynik, "nuta", "nuty", "nut")}`) : null,
        el(
          "div",
          { class: "rzad" },
          el(
            "button",
            {
              type: "button",
              class: "glowny duzy",
              onclick: () => {
                zMikrofonem = przelacznik.checked;
                start();
              },
            },
            ikona("graj"),
            "Start"
          ),
          el("button", { type: "button", class: "duzy", onclick: zamknij }, "Wróć")
        )
      )
    );
    kontener.querySelector("button.glowny").focus({ preventScroll: true });
  }

  async function start() {
    zatrzymaj();
    const moje = pokolenie;
    for (const b of kontener.querySelectorAll("button.glowny, input")) b.disabled = true;
    if (zMikrofonem) {
      const w = await mikrofon.wlacz();
      if (moje !== pokolenie) return;
      if (!w.ok) return pokazWstep(w.komunikat);
      egzaminator = nowyStanEgzaminatora();
      przestanSluchac = mikrofon.sluchaj(naPomiar);
      przestanMikrofon = nasluchuj("mikrofon", (z) => {
        if (!z.aktywny && z.komunikat) przerwij(`${z.komunikat} Gra przerwana, włącz mikrofon jeszcze raz.`);
      });
    }
    document.body.classList.add("w-rundzie");
    wstrzymajNagrody(true);
    let zapas = [];
    const nowaNuta = () => {
      if (!zapas.length) zapas = losujRunde("nutka", trudnosc, dane, Math.random, postep.wagaDla);
      return zapas.shift();
    };
    stan = nowyLot(trudnosc);
    punkty = 0;
    efekty = [];
    zbudujWidok();
    const pierwszyKrok = krokLotu(stan, 0, nowaNuta);
    stan = pierwszyKrok.stan;
    widok.nowaNuta = nowaNuta;
    ostatnio = performance.now();
    ramka = requestAnimationFrame(klatka);
  }

  function zbudujWidok() {
    const plotno = el("canvas", { class: "lot-plotno", role: "img", "aria-label": "Pięciolinia z lecącymi nutami" });
    const zycia = el("span", { class: "lot-zycia", role: "img" });
    const wynik = el("span", { class: "chip chip-punkty liczby" }, ikona("ptaszek"), "0");
    const opisNuty = el("p", { class: "dla-czytnika", "aria-live": "polite" });
    const odpowiedzi = el("div", { class: "odpowiedzi", role: "group", "aria-label": "Nazwa nuty najbliżej klucza" });
    const przyciski = przyciskiKlas("nutka", trudnosc, dane).map(({ klasa, przycisk }) =>
      el("button", { type: "button", class: `odpowiedz k${klasa}`, onclick: (e) => odpowiedz({ klasa }, e.currentTarget) }, przycisk)
    );
    odpowiedzi.append(...przyciski);
    odpowiedzi.classList.toggle("duzo", przyciski.length > 7);
    const slysze = zMikrofonem ? el("p", { class: "slysze-nuta", "aria-live": "polite" }, "Słucham…") : null;
    kontener.className = "quiz lot";
    kontener.replaceChildren(
      el(
        "div",
        { class: "quiz-gora" },
        el("button", { type: "button", class: "ikonowy cichy", "aria-label": "Zakończ grę", onclick: zamknij }, ikona("zamknij")),
        zycia,
        el("div", { class: "licznik-quizu" }, wynik)
      ),
      el("div", { class: "lot-scena" }, plotno),
      ...[opisNuty, slysze, odpowiedzi].filter(Boolean)
    );
    widok = { plotno, zycia, wynik, opisNuty, slysze, idOpisanej: null };
    dopasujRozmiar();
  }

  function dopasujRozmiar() {
    const { plotno } = widok;
    const szer = Math.max(280, plotno.parentElement.clientWidth || 320);
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    plotno.width = Math.round(szer * dpr);
    plotno.height = Math.round(WYSOKOSC * dpr);
    plotno.style.width = `${szer}px`;
    plotno.style.height = `${WYSOKOSC}px`;
    widok.szer = szer;
    widok.dpr = dpr;
  }

  function odswiezLiczniki() {
    widok.wynik.lastChild.textContent = String(stan.wynik);
    widok.zycia.setAttribute("aria-label", `Życia: ${stan.zycia} z ${ZYCIA}`);
    widok.zycia.replaceChildren(...Array.from({ length: ZYCIA }, (_, i) => el("span", { class: i < stan.zycia ? "pelne" : "puste" }, ikona("serce"))));
    const n = pierwsza(stan);
    if (n && n.id !== widok.idOpisanej) {
      widok.idOpisanej = n.id;
      widok.opisNuty.textContent = "Nowa nuta najbliżej klucza.";
    }
  }

  // Położenie nuty: x w pikselach CSS, y w jednostkach znaków.
  function xNuty(postepNuty) {
    const p = ruchOgraniczony() ? Math.floor(postepNuty * KROKI_BEZ_RUCHU) / KROKI_BEZ_RUCHU : postepNuty;
    const meta = 62;
    return widok.szer * START_X - (widok.szer * START_X - meta) * p;
  }

  function rysuj(teraz) {
    const { plotno, dpr, szer } = widok;
    const c = plotno.getContext("2d");
    if (!c) return;
    const atrament = kolor("--atrament");
    const zloto = kolor("--zloto");
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, szer, WYSOKOSC);
    const y0 = WYSOKOSC / 2 + 4; // linia g (druga od dołu) w pikselach
    const y = (jedn) => y0 + jedn * SKALA;
    c.strokeStyle = atrament;
    c.lineWidth = 1.2;
    for (let i = 0; i < 5; i++) {
      c.beginPath();
      c.moveTo(0, y(10 - 10 * i));
      c.lineTo(szer, y(10 - 10 * i));
      c.stroke();
    }
    // Strefa klucza: tu nuty nie mogą dolecieć.
    c.fillStyle = "rgb(229 72 77 / 10%)";
    c.fillRect(0, y(-38), 58, y(26) - y(-38));
    if (sciezki) {
      c.save();
      c.translate(12, y0);
      c.scale(SKALA, SKALA);
      c.fillStyle = atrament;
      c.fill(sciezki.klucz, "evenodd");
      c.restore();
    }
    const cel = pierwsza(stan);
    for (const n of stan.nuty) {
      const zapis = nutaPytania(n.p, dane);
      const x = xNuty(n.postep);
      const kol = n === cel ? zloto : atrament;
      c.strokeStyle = atrament;
      for (const p of liniePomocnicze(zapis.pozycja)) {
        c.beginPath();
        c.moveTo(x - 6, y(ySrodka(p)));
        c.lineTo(x + GLOWKA.szerokosc * SKALA + 6, y(ySrodka(p)));
        c.stroke();
      }
      if (!sciezki) continue;
      c.save();
      c.translate(x, y(ySrodka(zapis.pozycja)));
      c.scale(SKALA, SKALA);
      if (zapis.znak) {
        c.save();
        c.translate(-15, 0);
        c.fillStyle = atrament;
        c.fill(zapis.znak === "krzyzyk" ? sciezki.krzyzyk : sciezki.bemol, "evenodd");
        c.restore();
      }
      c.fillStyle = kol;
      c.fill(sciezki.glowka, "evenodd");
      if (n === cel) {
        c.lineWidth = 0.9;
        c.strokeStyle = atrament;
        c.stroke(sciezki.glowka);
      }
      const wDol = zapis.pozycja >= 4;
      c.beginPath();
      c.lineWidth = 1.1;
      c.strokeStyle = atrament;
      const xl = wDol ? 0.6 : GLOWKA.szerokosc - 0.6;
      c.moveTo(xl, 0);
      c.lineTo(xl, wDol ? 35 : -35);
      c.stroke();
      c.restore();
    }
    efekty = efekty.filter((e) => teraz - e.od < 700);
    for (const e of efekty) {
      const t = (teraz - e.od) / 700;
      c.globalAlpha = 1 - t;
      c.strokeStyle = e.kolor;
      c.lineWidth = 3;
      c.beginPath();
      c.arc(e.x, e.y, 10 + 26 * t, 0, Math.PI * 2);
      c.stroke();
      if (e.tekst) {
        c.fillStyle = e.kolor;
        c.font = "800 18px Bricolage Grotesque, Nunito, sans-serif";
        c.textAlign = "center";
        c.fillText(e.tekst, e.x, e.y - 22 - 16 * t);
      }
      c.globalAlpha = 1;
    }
  }

  function klatka(teraz) {
    ramka = null;
    if (!stan || stan.koniec) return;
    const dt = document.hidden ? 0 : Math.min(100, teraz - ostatnio);
    ostatnio = teraz;
    const w = krokLotu(stan, dt, widok.nowaNuta);
    stan = w.stan;
    for (const z of w.zdarzenia) {
      if (z.typ === "ucieczka") {
        dzwiekUI("zle");
        efekty.push({ x: 40, y: WYSOKOSC / 2, kolor: kolor("--zle"), od: teraz, tekst: nazwaDzwieku(z.p, dane) });
        postep.zglosOdpowiedz({ umiejetnosc: kluczUmiejetnosci(z.p, dane), dobrze: false, czasMs: 0, trudnosc, seria: 0, zrodlo: "lot" });
      }
    }
    odswiezLiczniki();
    rysuj(teraz);
    if (stan.koniec) return koniec();
    ramka = requestAnimationFrame(klatka);
  }

  function zgodna(p, odp) {
    if (Number.isInteger(odp.midi)) return porownaj(odp.midi, p.midi, trybDla(trudnosc));
    return sprawdz(p, odp.klasa);
  }

  function odpowiedz(odp, przycisk = null) {
    if (!stan || stan.koniec) return;
    const cel = pierwsza(stan);
    if (!cel) return;
    const x = xNuty(cel.postep);
    const yN = WYSOKOSC / 2 + 4 + ySrodka(nutaPytania(cel.p, dane).pozycja) * SKALA;
    const w = odpowiedzLotu(stan, odp, zgodna);
    if (!w.zdarzenie) return;
    stan = w.stan;
    const dobrze = w.zdarzenie.typ === "trafienie";
    const zdobyte = postep.zglosOdpowiedz({ umiejetnosc: kluczUmiejetnosci(cel.p, dane), dobrze, czasMs: 0, trudnosc, seria: stan.seria, zrodlo: "lot" });
    punkty += zdobyte;
    const teraz = performance.now();
    if (dobrze) {
      efekty.push({ x: x + 10, y: yN, kolor: kolor("--dobrze"), od: teraz, tekst: nazwaDzwieku(cel.p, dane) });
      dzwiekUI(stan.seria > 0 && stan.seria % 5 === 0 ? "seria" : "dobrze");
      if (przycisk) plusPunkty(zdobyte, przycisk);
    } else {
      dzwiekUI("zle");
      if (przycisk) {
        przycisk.classList.remove("bledna");
        void przycisk.offsetWidth;
        przycisk.classList.add("bledna");
        setTimeout(() => przycisk.classList.remove("bledna"), 400);
      }
    }
    odswiezLiczniki();
  }

  function naPomiar(pomiar) {
    if (!stan || stan.koniec || !egzaminator) return;
    const w = krokEgzaminatora(egzaminator, pomiar, { a4: dane.a4 });
    egzaminator = w.stan;
    for (const z of w.zdarzenia) {
      if (z.typ !== "nuta") continue;
      const m = dane.miejsca.find((x) => x.midi === z.midi);
      if (widok.slysze) widok.slysze.textContent = m ? `Słyszę ${m.nazwa}` : "Słyszę dźwięk spoza gryfu";
      odpowiedz({ midi: z.midi });
    }
  }

  function koniec() {
    zatrzymaj();
    audio.ucisz();
    const { premia, nagrody } = postep.zglosUkonczenie({ rodzaj: "gra", id: idRekorduLotu(trudnosc), trudnosc, wynik: stan.wynik, maks: stan.wynik + ZYCIA, czas: 0, punkty });
    const rekord = nagrody.some((n) => n.rodzaj === "rekord" && !n.pierwszy);
    kontener.className = "quiz lot";
    kontener.replaceChildren(
      el(
        "section",
        { class: "podsumowanie", "aria-labelledby": "lot-koniec" },
        rysujGryfka({ nastroj: rekord ? "swieto" : stan.wynik >= 10 ? "radosc" : "zacheta", rozmiar: 132 }),
        el("h2", { id: "lot-koniec" }, rekord ? "Nowy rekord!" : "Koniec gry"),
        el("p", { class: "wynik-duzy" }, String(stan.wynik)),
        el("p", {}, `${odmiana(stan.wynik, "nuta zbita", "nuty zbite", "nut zbitych")}, poziom ${POZIOMY[trudnosc].nazwa}`),
        el(
          "div",
          { class: "statystyki" },
          el("div", { class: "statystyka" }, el("strong", {}, String(stan.najdluzszaSeria)), el("span", {}, "najdłuższa seria")),
          el("div", { class: "statystyka" }, el("strong", {}, `×${stan.tempo.toFixed(2).replace(".", ",")}`), el("span", {}, "końcowe tempo")),
          el("div", { class: "statystyka" }, el("strong", {}, `+${punkty + premia}`), el("span", {}, odmiana(punkty + premia, "punkt", "punkty", "punktów")))
        ),
        el(
          "div",
          { class: "rzad" },
          el("button", { type: "button", class: "glowny duzy", onclick: () => pokazWstep() }, ikona("powtorka"), "Jeszcze raz"),
          el("button", { type: "button", class: "duzy", onclick: zamknij }, "Gotowe")
        )
      )
    );
    if (rekord) konfetti();
    kontener.querySelector("button").focus({ preventScroll: true });
    document.body.classList.remove("w-rundzie");
    wstrzymajNagrody(false);
    stan = null;
  }

  function zamknij() {
    zakoncz();
    opcje.naZamkniecie();
  }

  function zakoncz() {
    zatrzymaj();
    audio.ucisz();
    stan = null;
    document.body.classList.remove("w-rundzie");
    wstrzymajNagrody(false);
    window.removeEventListener("resize", naZmianeRozmiaru);
  }

  const naZmianeRozmiaru = () => {
    if (widok && stan) dopasujRozmiar();
  };
  window.addEventListener("resize", naZmianeRozmiaru);

  pokazWstep();
  return { zakoncz };
}
