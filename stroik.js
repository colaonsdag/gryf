// Stroik: mikrofon -> wykrywanie wysokości -> wskazówka. Dźwięk zostaje w przeglądarce.

import { el, svg } from "./dom.js";
import * as audio from "./audio.js";
import * as ekran from "./ekran.js";
import { wykryjWysokosc } from "./wysokosc.js";
import {
  STAN_DOBRZE_POCZATKOWY,
  centyMiedzy,
  czestotliwoscMidi,
  mediana,
  najblizszaStruna,
  opisWyniku,
  rozmiarOkna,
  slowoPolton,
  stanDobrze,
} from "./stroik-rdzen.js";

const INTERWAL_ANALIZY = 50; // ms
const HISTORIA = 7;
const CISZA_MS = 400;

const OPISY_BLEDOW = {
  NotAllowedError: "Nie ma zgody na mikrofon. Pozwól na niego w ustawieniach strony (ikona przy adresie) i włącz go jeszcze raz. Na iPhonie zamknij Gryf i otwórz go od nowa.",
  SecurityError: "Nie ma zgody na mikrofon. Pozwól na niego w ustawieniach strony (ikona przy adresie) i włącz go jeszcze raz. Na iPhonie zamknij Gryf i otwórz go od nowa.",
  NotFoundError: "Nie znaleziono mikrofonu. Podłącz mikrofon i spróbuj jeszcze raz.",
  OverconstrainedError: "Nie znaleziono mikrofonu. Podłącz mikrofon i spróbuj jeszcze raz.",
  NotReadableError: "Mikrofon używa inny program. Zamknij go i spróbuj jeszcze raz.",
};
const BRAK_MIKROFONU = "Ta przeglądarka nie pozwala na użycie mikrofonu.";
const NIEZNANY_BLAD = "Nie udało się włączyć mikrofonu. Sprawdź jego podłączenie i spróbuj jeszcze raz.";

let wylaczAktualny = () => {};

// Wołane z app.js przy opuszczeniu zakładki Stroik.
export function wylacz() {
  wylaczAktualny();
}

function znaczekGotowa() {
  return el(
    "span",
    { class: "znaczek", hidden: true },
    svg("svg", { viewBox: "0 0 16 16", class: "ikona-mala", "aria-hidden": "true" }, svg("path", { d: "M2 8.5 L6 12.5 L14 3.5", class: "ptaszek" })),
    " gotowa"
  );
}

function zbudujWskazowke() {
  const igla = svg("line", { class: "igla", x1: 0, x2: 0, y1: -4, y2: 30 });
  const korzen = svg(
    "svg",
    { viewBox: "-62 -12 124 56", class: "wskazowka-svg", role: "img", "aria-label": "Wskazówka od minus 50 do plus 50 centów" },
    svg("rect", { class: "strefa-dobrze", x: -5, y: 8, width: 10, height: 12 }),
    svg("line", { class: "podzialka", x1: -50, x2: 50, y1: 14, y2: 14 }),
    ...[-50, -25, 0, 25, 50].map((c) =>
      svg("line", { class: "kreska", x1: c, x2: c, y1: c === 0 ? 4 : 9, y2: c === 0 ? 24 : 19 })
    ),
    svg("text", { class: "podpis-skali", x: -50, y: 40, "text-anchor": "middle" }, "−50"),
    svg("text", { class: "podpis-skali", x: 0, y: 40, "text-anchor": "middle" }, "0"),
    svg("text", { class: "podpis-skali", x: 50, y: 40, "text-anchor": "middle" }, "+50"),
    igla
  );
  return {
    element: korzen,
    ustaw(centy) {
      const c = centy === null ? 0 : Math.max(-50, Math.min(50, centy));
      igla.setAttribute("transform", `translate(${c} 0)`);
      igla.classList.toggle("igla-nieaktywna", centy === null);
    },
  };
}

export function zbudujStroik(dane) {
  const $ = (id) => document.getElementById(id);
  const komunikat = $("stroik-komunikat");
  if (!dane) {
    komunikat.textContent = "Nie udało się wczytać danych. Odśwież stronę.";
    return;
  }

  const struny = dane.struny.slice().sort((a, b) => b.numer - a.numer); // od 6 do 1
  let a4 = 440;
  let trybAuto = true;
  let wybrana = null; // numer struny przy stałym wyborze
  let rozpoznana = null; // numer struny w trybie automatycznym
  let gotowe = new Set();
  let historia = [];
  let stanD = STAN_DOBRZE_POCZATKOWY;
  let ostatniPomiar = 0;
  let ignorujDo = 0;
  let strumien = null;
  let ctxMikrofonu = null;
  let czekaNaZgode = false;
  let zrodlo = null;
  let analizator = null;
  let bufor = null;
  let licznik = null;

  const przyciski = new Map();
  const wskazowka = zbudujWskazowke();
  $("wskazowka").append(wskazowka.element);

  for (const s of struny) {
    const znaczek = znaczekGotowa();
    const przycisk = el(
      "button",
      { type: "button", class: "struna-przycisk", "aria-pressed": "false", "aria-label": `Struna ${s.numer}, ${s.etykieta}` },
      el("span", { class: "struna-etykieta" }, s.etykieta),
      el("span", { class: "struna-numer" }, `struna ${s.numer}`),
      znaczek
    );
    przycisk.addEventListener("click", () => {
      trybAuto = false;
      wybrana = s.numer;
      historia = [];
      stanD = STAN_DOBRZE_POCZATKOWY;
      odswiezPrzyciski();
      pokazWynik(null, null);
    });
    przyciski.set(s.numer, { przycisk, znaczek });
    $("struny-stroika").append(przycisk);
  }

  function celNumer() {
    return trybAuto ? rozpoznana : wybrana;
  }

  function struna(numer) {
    return struny.find((s) => s.numer === numer) || null;
  }

  function odswiezPrzyciski() {
    for (const [numer, { przycisk, znaczek }] of przyciski) {
      const wybranaTeraz = !trybAuto && wybrana === numer;
      przycisk.setAttribute("aria-pressed", wybranaTeraz ? "true" : "false");
      przycisk.classList.toggle("rozpoznana", trybAuto && rozpoznana === numer);
      przycisk.classList.toggle("nastrojona", gotowe.has(numer));
      znaczek.hidden = !gotowe.has(numer);
    }
    const tryb = $("tryb-auto");
    tryb.setAttribute("aria-pressed", trybAuto ? "true" : "false");
    $("stroik-wszystkie").hidden = gotowe.size < struny.length;
  }

  function pokazWynik(centy, cel) {
    const nazwaCelu = $("stroik-cel");
    const wynik = $("stroik-wynik");
    wskazowka.ustaw(centy);
    wynik.classList.remove("dobrze", "zle");
    if (cel === null) {
      nazwaCelu.textContent = trybAuto ? "Zagraj strunę" : `Struna ${wybrana} (${struna(wybrana).etykieta})`;
      wynik.textContent = strumien ? "Pozwól jej wybrzmieć" : "";
      $("stroik-centy").textContent = "";
      return;
    }
    nazwaCelu.textContent = `Struna ${cel.numer} (${cel.etykieta})`;
    $("stroik-centy").textContent = `${centy > 0 ? "+" : ""}${Math.round(centy)} centów`;
    if (Math.abs(centy) > 50) {
      const n = Math.max(1, Math.round(Math.abs(centy) / 100));
      wynik.textContent =
        centy < 0
          ? `Jesteś o ${n} ${slowoPolton(n)} za nisko, podkręć`
          : `Jesteś o ${n} ${slowoPolton(n)} za wysoko, popuść`;
      return;
    }
    const opis = opisWyniku(centy);
    if (opis === "blisko") {
      if (stanD.dobrze) {
        wynik.textContent = "Dobrze";
        wynik.classList.add("dobrze");
      } else {
        wynik.textContent = "Trzymaj tak";
      }
    } else {
      wynik.textContent = opis;
    }
  }

  function analizuj() {
    if (!analizator || !ctxMikrofonu) return;
    const teraz = performance.now();
    if (teraz < ignorujDo) {
      historia = [];
      return;
    }
    analizator.getFloatTimeDomainData(bufor);
    const hz = wykryjWysokosc(bufor, ctxMikrofonu.sampleRate);
    if (hz === null) {
      stanD = stanDobrze(stanD, null, teraz);
      if (teraz - ostatniPomiar > CISZA_MS) {
        historia = [];
        if (trybAuto) rozpoznana = null;
        pokazWynik(null, null);
        odswiezPrzyciski();
      }
      return;
    }
    ostatniPomiar = teraz;
    historia.push(12 * Math.log2(hz / a4));
    if (historia.length > HISTORIA) historia.shift();
    const wygladzoneHz = a4 * 2 ** (mediana(historia) / 12);
    let cel;
    if (trybAuto) {
      cel = najblizszaStruna(wygladzoneHz, struny, a4);
      rozpoznana = cel.numer;
    } else {
      cel = struna(wybrana);
    }
    const centy = centyMiedzy(wygladzoneHz, czestotliwoscMidi(cel.midi, a4));
    stanD = stanDobrze(stanD, centy, teraz);
    if (stanD.dobrze && !gotowe.has(cel.numer)) gotowe.add(cel.numer);
    pokazWynik(centy, cel);
    odswiezPrzyciski();
  }

  function wylaczMikrofon() {
    if (licznik !== null) {
      clearInterval(licznik);
      licznik = null;
    }
    if (strumien) {
      for (const sciezka of strumien.getTracks()) sciezka.stop();
      strumien = null;
    }
    if (zrodlo) {
      zrodlo.disconnect();
      zrodlo = null;
    }
    if (analizator) {
      analizator.disconnect();
      analizator = null;
    }
    zamknijKontekstMikrofonu();
    audio.ustawSesje("playback");
    ekran.zwolnij("mikrofon");
    historia = [];
    stanD = STAN_DOBRZE_POCZATKOWY;
    $("mikrofon").textContent = "Włącz mikrofon";
    $("mikrofon").setAttribute("aria-pressed", "false");
    wskazowka.ustaw(null);
  }

  function zamknijKontekstMikrofonu() {
    if (!ctxMikrofonu) return;
    const stary = ctxMikrofonu;
    ctxMikrofonu = null;
    try {
      stary.close().catch(() => {});
    } catch {
      // już zamknięty
    }
  }

  function systemOdebralMikrofon(sciezkaStrumienia) {
    if (strumien !== sciezkaStrumienia) return;
    wylaczMikrofon();
    komunikat.textContent = "System odebrał mikrofon. Włącz mikrofon jeszcze raz.";
    pokazWynik(null, null);
  }

  function schowano() {
    if (!document.hidden || !strumien) return;
    wylaczMikrofon();
    komunikat.textContent = "Aplikacja była schowana, więc mikrofon jest wyłączony. Włącz mikrofon jeszcze raz.";
    pokazWynik(null, null);
  }
  document.addEventListener("visibilitychange", schowano);
  window.addEventListener("pagehide", () => {
    if (!strumien) return;
    wylaczMikrofon();
    komunikat.textContent = "Aplikacja była schowana, więc mikrofon jest wyłączony. Włącz mikrofon jeszcze raz.";
    pokazWynik(null, null);
  });
  wylaczAktualny = () => {
    if (strumien) {
      wylaczMikrofon();
      komunikat.textContent = "Mikrofon jest wyłączony.";
      pokazWynik(null, null);
    }
  };

  async function wlaczMikrofon() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      komunikat.textContent = BRAK_MIKROFONU;
      return;
    }
    if (czekaNaZgode || strumien) return;
    czekaNaZgode = true;
    audio.ustawSesje("play-and-record");
    let nowy = null;
    let ctx = null;
    try {
      nowy = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      });
      if (location.hash !== "#stroik" || document.hidden) {
        for (const sciezka of nowy.getTracks()) sciezka.stop();
        audio.ustawSesje("playback");
        return;
      }
      // Własny kontekst po zgodzie: jego częstotliwość próbkowania zgadza się ze sprzętem.
      ctx = audio.nowyKontekst();
      try {
        await Promise.race([ctx.resume(), new Promise((koniec) => setTimeout(koniec, 1000))]);
      } catch {
        // spróbujemy mimo to
      }
      zrodlo = ctx.createMediaStreamSource(nowy);
      analizator = ctx.createAnalyser();
      analizator.fftSize = rozmiarOkna(ctx.sampleRate);
      bufor = new Float32Array(analizator.fftSize);
      zrodlo.connect(analizator); // bez połączenia z wyjściem, żeby nie było sprzężenia
      ctxMikrofonu = ctx;
      strumien = nowy;
      for (const sciezka of nowy.getTracks()) {
        sciezka.addEventListener("ended", () => systemOdebralMikrofon(nowy));
      }
      ekran.trzymaj("mikrofon");
      licznik = setInterval(analizuj, INTERWAL_ANALIZY);
      $("mikrofon").textContent = "Wyłącz mikrofon";
      $("mikrofon").setAttribute("aria-pressed", "true");
      komunikat.textContent = "Mikrofon działa. Graj jedną strunę naraz.";
      pokazWynik(null, null);
    } catch (blad) {
      if (nowy) for (const sciezka of nowy.getTracks()) sciezka.stop();
      if (zrodlo) {
        zrodlo.disconnect();
        zrodlo = null;
      }
      analizator = null;
      strumien = null;
      if (ctx) {
        try {
          ctx.close().catch(() => {});
        } catch {
          // już zamknięty
        }
      }
      ctxMikrofonu = null;
      audio.ustawSesje("playback");
      ekran.zwolnij("mikrofon");
      komunikat.textContent = OPISY_BLEDOW[blad && blad.name] || NIEZNANY_BLAD;
    } finally {
      czekaNaZgode = false;
    }
  }

  $("mikrofon").addEventListener("click", () => {
    if (strumien) {
      wylaczMikrofon();
      komunikat.textContent = "Mikrofon jest wyłączony.";
      pokazWynik(null, null);
    } else {
      wlaczMikrofon();
    }
  });

  $("tryb-auto").addEventListener("click", () => {
    trybAuto = true;
    historia = [];
    stanD = STAN_DOBRZE_POCZATKOWY;
    odswiezPrzyciski();
    pokazWynik(null, null);
  });

  $("posluchaj").addEventListener("click", () => {
    const numer = celNumer();
    const s = numer === null ? null : struna(numer);
    if (!s) {
      komunikat.textContent = "Wybierz strunę, żeby jej posłuchać.";
      return;
    }
    const czas = audio.zagrajDzwiek(s.midi, a4);
    ignorujDo = performance.now() + czas * 1000 + 200;
    historia = [];
    stanD = STAN_DOBRZE_POCZATKOWY;
    komunikat.textContent = `Gra struna ${s.numer} (${s.etykieta}).`;
  });

  function ustawA4(wartosc) {
    const liczba = Math.round(Number(wartosc));
    a4 = Number.isFinite(liczba) ? Math.min(450, Math.max(430, liczba)) : 440;
    $("a4-pole").value = String(a4);
    gotowe = new Set();
    historia = [];
    stanD = STAN_DOBRZE_POCZATKOWY;
    odswiezPrzyciski();
  }
  $("a4-minus").addEventListener("click", () => ustawA4(a4 - 1));
  $("a4-plus").addEventListener("click", () => ustawA4(a4 + 1));
  $("a4-pole").addEventListener("change", (e) => ustawA4(e.target.value));

  ustawA4(440);
  pokazWynik(null, null);
}
