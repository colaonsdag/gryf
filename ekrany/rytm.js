// Rytm z metronomem: takt wstępu, potem uczeń gra wskazaną nutę na „raz” (mikrofon)
// albo stuka w ekran na każde uderzenie. Ocena: czy na czas i czy ta nuta. Nic nie robi przy imporcie.

import { el } from "../dom.js";
import * as audio from "../audio.js";
import * as postep from "../postep.js";
import * as mikrofon from "../mikrofon.js";
import { ikona } from "../ikony.js";
import { rysujGryfka } from "../maskotka.js";
import { dzwiekUI } from "../dzwieki-ui.js";
import { konfetti, wstrzymajNagrody, pasekPostepu } from "../ui.js";
import { rysujPieciolinie } from "../pieciolinia.js";
import { losujRunde, kluczUmiejetnosci, nutaPytania, nazwaDzwieku } from "../quiz-rdzen.js";
import { nowyStanEgzaminatora, krokEgzaminatora, porownaj, trybDla } from "../egzaminator-rdzen.js";
import { TEMPO, TOLERANCJA_MS, planRytmu, ocenUderzenie, nowyStanRytmu, zapiszUderzenie, podsumujRytm, ocenaUderzenia } from "../rytm-rdzen.js";
import { odmiana } from "../odmiana.js";
import { nasluchuj } from "../zdarzenia.js";

export const TAKTY = { gitara: 8, stuk: 4 };
const OPOZNIENIE_STARTU_MS = 700;
// Pomiar mikrofonu przychodzi co 50 ms, a wykrycie uderzenia spóźnia się o część okna analizy.
const OPOZNIENIE_MIKROFONU_MS = 60;
const NUTA_PO_UDERZENIU_MS = 350; // nuta musi zabrzmieć wkrótce po uderzeniu, inaczej to był klik metronomu

export const idRekorduRytmu = (tryb, trudnosc) => `rytm.${tryb}.${trudnosc}`;

// opcje: {trudnosc, naZamkniecie()}
export function uruchomRytm(kontener, dane, opcje) {
  const trudnosc = opcje.trudnosc;
  const tolerancja = TOLERANCJA_MS[trudnosc];
  let gra = null;
  let ramka = null;
  let przestanSluchac = null;
  let przestanMikrofon = null;
  // Każde zatrzymanie unieważnia start, który jeszcze czeka na mikrofon albo dźwięk (podwójne stuknięcie, zamknięcie).
  let pokolenie = 0;

  function zatrzymaj() {
    pokolenie += 1;
    if (ramka) cancelAnimationFrame(ramka);
    ramka = null;
    if (przestanSluchac) przestanSluchac();
    przestanSluchac = null;
    mikrofon.wylacz();
    if (gra) for (const z of gra.klikniecia) {
      try {
        z.stop();
      } catch {
        // już zagrane
      }
    }
    document.removeEventListener("keydown", klawisz);
    document.removeEventListener("visibilitychange", naSchowanie);
    if (przestanMikrofon) przestanMikrofon();
    przestanMikrofon = null;
  }

  // Przerwanie rundy (schowana aplikacja, utrata mikrofonu): bez zapisu wyniku, z wyjaśnieniem.
  function przerwij(komunikat) {
    if (!gra) return;
    zatrzymaj();
    gra = null;
    document.body.classList.remove("w-rundzie");
    wstrzymajNagrody(false);
    pokazWstep(komunikat);
  }

  function naSchowanie() {
    if (document.hidden) przerwij("Aplikacja była schowana, więc ćwiczenie zostało przerwane. Zacznij jeszcze raz.");
  }

  function pokazWstep(komunikat = null) {
    zatrzymaj();
    const r = (tryb) => postep.profil().rekordy[idRekorduRytmu(tryb, trudnosc)];
    const opisRekordu = (tryb) => (r(tryb) ? ` Rekord: ${r(tryb).wynik}/${tryb === "gitara" ? TAKTY.gitara : TAKTY.stuk * 4}.` : "");
    kontener.className = "quiz rytm";
    kontener.replaceChildren(
      el(
        "section",
        { class: "podsumowanie wstep-gry", "aria-labelledby": "rytm-tytul" },
        el("span", { class: "znak-gry" }, ikona("metronom")),
        el("h2", { id: "rytm-tytul" }, "Rytm z metronomem"),
        el("p", {}, `Tempo ${TEMPO[trudnosc]} uderzeń na minutę. Najpierw jeden takt na wejście: posłuchaj czterech kliknięć, potem graj.`),
        komunikat ? el("p", { class: "ostrzezenie", role: "alert" }, komunikat) : null,
        el(
          "div",
          { class: "wybor-trybu" },
          el(
            "button",
            { type: "button", class: "karta-trybu", onclick: () => start("gitara") },
            ikona("gitara"),
            el("strong", {}, "Graj na gitarze"),
            el("span", {}, `Na „raz” każdego taktu zagraj nutę z pięciolinii. ${TAKTY.gitara} taktów. Mikrofon, wersja beta.${opisRekordu("gitara")}`)
          ),
          el(
            "button",
            { type: "button", class: "karta-trybu", onclick: () => start("stuk") },
            ikona("kroki"),
            el("strong", {}, "Stukaj w rytm"),
            el("span", {}, `Stuknij w ekran albo spację na każde kliknięcie. ${TAKTY.stuk} takty, bez mikrofonu.${opisRekordu("stuk")}`)
          )
        ),
        el("p", { class: "cichy-tekst" }, "Najlepiej w słuchawkach: wtedy mikrofon nie słyszy metronomu."),
        el("button", { type: "button", class: "duzy", onclick: zamknij }, "Wróć")
      )
    );
  }

  async function start(tryb) {
    zatrzymaj();
    const moje = pokolenie;
    for (const k of kontener.querySelectorAll(".karta-trybu")) k.disabled = true;
    if (tryb === "gitara") {
      const w = await mikrofon.wlacz();
      if (moje !== pokolenie) return;
      if (!w.ok) return pokazWstep(w.komunikat);
    }
    await audio.wznow();
    if (moje !== pokolenie) return;
    const ctx = audio.kontekst();
    const tempo = TEMPO[trudnosc];
    const startAudio = ctx.currentTime + OPOZNIENIE_STARTU_MS / 1000;
    const startMs = performance.now() + OPOZNIENIE_STARTU_MS + (ctx.outputLatency || 0) * 1000;
    const plan = planRytmu({ startMs, tempo, takty: TAKTY[tryb], naKazda: tryb === "stuk" });
    const nuty = tryb === "gitara" ? losujRunde("nutka", trudnosc, dane, Math.random, postep.wagaDla).slice(0, plan.cele.length) : [];
    gra = {
      tryb,
      plan,
      nuty,
      stan: nowyStanRytmu(plan.cele.length),
      // Okno, w którym uderzenie liczy się do celu: pół odstępu między celami (na gitarze cały jeden takt to 4 uderzenia).
      okno: tryb === "gitara" ? 2 * plan.okresMs : plan.okresMs,
      punkty: 0,
      klikniecia: plan.uderzenia.map((_, i) => audio.kliknij(startAudio + (i * plan.okresMs) / 1000, i % plan.metrum === 0 ? "akcent" : i < plan.wstep.length ? "ciche" : "mocne")),
      egzaminator: nowyStanEgzaminatora(),
      ostatnieUderzenie: null,
      ostatniWynik: null,
    };
    document.body.classList.add("w-rundzie");
    wstrzymajNagrody(true);
    zbudujWidok();
    if (tryb === "gitara") {
      przestanSluchac = mikrofon.sluchaj(naPomiar);
      przestanMikrofon = nasluchuj("mikrofon", (z) => {
        if (!z.aktywny && z.komunikat) przerwij(`${z.komunikat} Ćwiczenie przerwane, włącz mikrofon jeszcze raz.`);
      });
    } else document.addEventListener("keydown", klawisz);
    document.addEventListener("visibilitychange", naSchowanie);
    ramka = requestAnimationFrame(klatka);
  }

  function zbudujWidok() {
    const { tryb, plan } = gra;
    const swiatla = el("div", { class: "swiatla-taktu", "aria-hidden": "true" }, Array.from({ length: plan.metrum }, (_, i) => el("span", { class: i === 0 ? "raz" : "" })));
    const licznik = el("p", { class: "rytm-licznik", "aria-live": "polite" });
    const ocena = el("p", { class: "rytm-ocena", "aria-live": "polite" });
    const nuta = el("div", { class: "blok-pieciolinii rytm-nuta" });
    const pad =
      tryb === "stuk"
        ? el("button", { type: "button", class: "pad-rytmu", onpointerdown: (e) => { e.preventDefault(); uderzenie(performance.now(), true); } }, ikona("kroki"), "Stuk")
        : el("p", { class: "slysze-nuta", "aria-live": "polite" }, "Słucham…");
    kontener.className = `quiz rytm tryb-${tryb}`;
    kontener.replaceChildren(
      el(
        "div",
        { class: "quiz-gora" },
        el("button", { type: "button", class: "ikonowy cichy", "aria-label": "Zakończ ćwiczenie rytmu", onclick: zamknij }, ikona("zamknij")),
        el("div", { class: "rytm-postep" }),
        el("span", { class: "chip liczby" }, `${TEMPO[trudnosc]} BPM`)
      ),
      ...[licznik, swiatla, tryb === "gitara" ? nuta : null, ocena, pad].filter(Boolean)
    );
    gra.widok = { swiatla, licznik, ocena, nuta, pad, pokazanaNuta: -1 };
  }

  function klatka(teraz) {
    ramka = null;
    if (!gra) return;
    const { plan, widok, tryb } = gra;
    const nr = Math.floor((teraz - plan.uderzenia[0]) / plan.okresMs);
    const wstep = nr < plan.wstep.length;
    const wTakcie = ((nr % plan.metrum) + plan.metrum) % plan.metrum;
    [...widok.swiatla.children].forEach((s, i) => s.classList.toggle("teraz", nr >= 0 && i === wTakcie));
    widok.swiatla.classList.toggle("wstep", wstep);
    if (nr < 0) widok.licznik.textContent = "Przygotuj się…";
    else if (wstep) widok.licznik.textContent = `Wejście: ${plan.metrum - wTakcie}`;
    else widok.licznik.textContent = `Takt ${Math.min(TAKTY[tryb], Math.floor((nr - plan.wstep.length) / plan.metrum) + 1)} z ${TAKTY[tryb]}`;
    const postepGry = Math.max(0, Math.min(1, (teraz - plan.cele[0] + plan.okresMs) / (plan.koniecMs - plan.cele[0] + plan.okresMs)));
    kontener.querySelector(".rytm-postep").replaceChildren(pasekPostepu(100 * postepGry, "Postęp ćwiczenia"));
    if (tryb === "gitara") {
      // Pokazujemy nutę najbliższego „raz”, który jeszcze nie minął (z marginesem tolerancji).
      const i = plan.cele.findIndex((t) => t + tolerancja > teraz);
      if (i !== widok.pokazanaNuta && i >= 0) {
        widok.pokazanaNuta = i;
        const p = gra.nuty[i];
        widok.nuta.replaceChildren(
          rysujPieciolinie({ nuty: [{ ...nutaPytania(p, dane), klasa: p.klasa }], nazwa: nazwaDzwieku(p, dane), bezNazwy: trudnosc !== "latwy", kolory: "brak" }),
          trudnosc === "latwy" ? el("span", { class: "podpis-rytmu" }, nazwaDzwieku(p, dane)) : null
        );
      }
    }
    if (teraz > plan.koniecMs + 300) return koniec();
    ramka = requestAnimationFrame(klatka);
  }

  function uderzenie(tMs, dobraNuta) {
    if (!gra) return;
    const { plan } = gra;
    const w = zapiszUderzenie(gra.stan, { tMs, dobraNuta }, plan.cele, tolerancja, gra.okno);
    if (!w.wynik) return;
    gra.stan = w.stan;
    const dobrze = w.wynik.trafienie && w.wynik.dobraNuta;
    const p = gra.tryb === "gitara" ? gra.nuty[w.wynik.indeks] : null;
    gra.punkty += postep.zglosOdpowiedz({ umiejetnosc: p ? kluczUmiejetnosci(p, dane) : null, dobrze, czasMs: Math.abs(w.wynik.odchylenieMs), trudnosc, seria: 0, zrodlo: "rytm" });
    const slowo = !w.wynik.dobraNuta ? `To nie ${nazwaDzwieku(p, dane)}` : ocenaUderzenia(w.wynik, tolerancja);
    gra.widok.ocena.className = `rytm-ocena ${dobrze ? "dobrze" : "zle"}`;
    gra.widok.ocena.replaceChildren(el("strong", {}, slowo), el("span", {}, ` ${w.wynik.odchylenieMs > 0 ? "+" : ""}${w.wynik.odchylenieMs} ms`));
    dzwiekUI(dobrze ? "dobrze" : "zle");
  }

  const klawisz = (e) => {
    if (e.code !== "Space" || e.repeat || !gra || gra.tryb !== "stuk") return;
    e.preventDefault();
    uderzenie(performance.now(), true);
  };

  function naPomiar(pomiar) {
    if (!gra || gra.tryb !== "gitara") return;
    const w = krokEgzaminatora(gra.egzaminator, pomiar, { a4: dane.a4 });
    gra.egzaminator = w.stan;
    for (const z of w.zdarzenia) {
      if (z.typ === "uderzenie") gra.ostatnieUderzenie = z.tMs;
      if (z.typ !== "nuta") continue;
      const m = dane.miejsca.find((x) => x.midi === z.midi);
      gra.widok.pad.textContent = m ? `Słyszę ${m.nazwa}` : "Słyszę dźwięk";
      // Krótki klik metronomu nie daje stabilnej nuty, więc liczy się tylko uderzenie, po którym brzmi dźwięk.
      if (gra.ostatnieUderzenie === null || z.tMs - gra.ostatnieUderzenie > NUTA_PO_UDERZENIU_MS) continue;
      const t = gra.ostatnieUderzenie - OPOZNIENIE_MIKROFONU_MS;
      gra.ostatnieUderzenie = null;
      const o = ocenUderzenie(t, gra.plan.cele, tolerancja);
      uderzenie(t, porownaj(z.midi, gra.nuty[o.indeks].midi, trybDla(trudnosc)));
    }
  }

  function koniec() {
    const { tryb, punkty } = gra;
    const s = podsumujRytm(gra.stan);
    zatrzymaj();
    const { premia, nagrody } = postep.zglosUkonczenie({ rodzaj: "gra", id: idRekorduRytmu(tryb, trudnosc), trudnosc, wynik: s.trafione, maks: s.razem, czas: 0, punkty });
    const rekord = nagrody.some((n) => n.rodzaj === "rekord" && !n.pierwszy);
    const rada =
      s.tendencja === "pospiech"
        ? `Spieszysz się: średnio ${-s.srednieOdchylenieMs} ms przed kliknięciem. Poczekaj na klik.`
        : s.tendencja === "spoznienie"
          ? `Spóźniasz się: średnio ${s.srednieOdchylenieMs} ms po kliknięciu. Przygotuj palce wcześniej.`
          : s.trafione > 0
            ? "Trzymasz tempo bez spieszenia i spóźniania."
            : tryb === "gitara"
              ? "Mikrofon nie usłyszał nut na czas. Graj głośniej, bliżej telefonu, najlepiej w słuchawkach."
              : "Stukaj razem z kliknięciami metronomu.";
    gra = null;
    kontener.className = "quiz rytm";
    kontener.replaceChildren(
      el(
        "section",
        { class: "podsumowanie", "aria-labelledby": "rytm-koniec" },
        rysujGryfka({ nastroj: s.procent === 100 ? "swieto" : s.procent >= 70 ? "radosc" : "zacheta", rozmiar: 132 }),
        el("h2", { id: "rytm-koniec" }, rekord ? "Nowy rekord!" : s.procent >= 70 ? "Równo i na czas!" : "Ćwicz dalej, rytm przyjdzie"),
        el("p", { class: "wynik-duzy" }, `${s.trafione}/${s.razem}`),
        el("p", {}, rada),
        el(
          "div",
          { class: "statystyki" },
          el("div", { class: "statystyka" }, el("strong", {}, `${s.procent}%`), el("span", {}, "na czas")),
          el("div", { class: "statystyka" }, el("strong", {}, `+${punkty + premia}`), el("span", {}, odmiana(punkty + premia, "punkt", "punkty", "punktów")))
        ),
        el(
          "div",
          { class: "rzad" },
          el("button", { type: "button", class: "glowny duzy", onclick: () => start(tryb) }, ikona("powtorka"), "Jeszcze raz"),
          el("button", { type: "button", class: "duzy", onclick: zamknij }, "Gotowe")
        )
      )
    );
    if (rekord || s.procent === 100) konfetti();
    document.body.classList.remove("w-rundzie");
    wstrzymajNagrody(false);
    kontener.querySelector("button").focus({ preventScroll: true });
  }

  function zamknij() {
    zakoncz();
    opcje.naZamkniecie();
  }

  function zakoncz() {
    zatrzymaj();
    gra = null;
    audio.ucisz();
    document.body.classList.remove("w-rundzie");
    wstrzymajNagrody(false);
  }

  pokazWstep();
  return { zakoncz };
}
