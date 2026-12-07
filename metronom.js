// Metronom: uderzenia układane z wyprzedzeniem na zegarze AudioContext, budzik w Web Workerze.

import { wczytaj, zapisz } from "./pamiec.js";
import { el } from "./dom.js";
import * as audio from "./audio.js";
import * as ekran from "./ekran.js";
import {
  decyzjaPoPrzerwie,
  nazwaTempa,
  ograniczTempo,
  sprawdzUstawienia,
  tempoZeStukniec,
  ulozUderzenia,
} from "./metronom-rdzen.js";

const KLUCZ = "gryf.metronom";
const WYPRZEDZENIE = 0.2; // sekundy układane naprzód
const INTERWAL = 25; // ms budzika

export function zbudujMetronom() {
  const $ = (id) => document.getElementById(id);
  let ust = sprawdzUstawienia(wczytaj(KLUCZ, null));
  let gra = false;
  let stan = null;
  let ctxStartu = null;
  let worker = null;
  let kolejka = [];
  let planowane = [];
  let stuki = [];
  let kolka = [];
  let biezace = -1;

  const znacznik = document.querySelector("#zakl-metronom .gra");

  function zaznacz(numer) {
    if (biezace >= 0 && kolka[biezace]) kolka[biezace].classList.remove("biezace");
    biezace = numer;
    if (numer >= 0 && kolka[numer]) kolka[numer].classList.add("biezace");
  }

  function zbudujKolka() {
    const rzad = $("kolka");
    rzad.replaceChildren();
    kolka = [];
    for (let i = 0; i < ust.uderzenia; i++) {
      const k = el("span", { class: i === 0 && ust.akcent ? "kolko pierwsze" : "kolko" });
      kolka.push(k);
      rzad.append(k);
    }
    biezace = -1;
  }

  function odswiez(zrodlo) {
    $("tempo-wartosc").textContent = String(ust.tempo);
    $("tempo-nazwa").textContent = nazwaTempa(ust.tempo);
    $("tempo-suwak").value = String(ust.tempo);
    if (zrodlo !== "pole") $("tempo-pole").value = String(ust.tempo);
    $("uderzenia").value = String(ust.uderzenia);
    $("akcent").checked = ust.akcent;
    $("podzial").value = String(ust.podzial);
    $("start").textContent = gra ? "Stop" : "Start";
    $("start").setAttribute("aria-pressed", gra ? "true" : "false");
    if (znacznik) znacznik.hidden = !gra;
  }

  function zmien(zmiany, zrodlo) {
    const poprzednie = ust;
    ust = sprawdzUstawienia({ ...ust, ...zmiany });
    zapisz(KLUCZ, ust);
    if (poprzednie.uderzenia !== ust.uderzenia || poprzednie.akcent !== ust.akcent) {
      const numer = biezace;
      zbudujKolka();
      if (gra) zaznacz(Math.min(numer, ust.uderzenia - 1));
    }
    odswiez(zrodlo);
  }

  function ustawTempo(wartosc, zrodlo) {
    zmien({ tempo: ograniczTempo(wartosc) }, zrodlo);
  }

  function tick() {
    if (!gra || !stan) return;
    const c = audio.kontekst();
    if (c !== ctxStartu) {
      // kontekst został zamknięty i utworzony od nowa: zegar zaczął się od zera, więc stajemy
      stop();
      return;
    }
    const decyzja = decyzjaPoPrzerwie({
      gra,
      stanKontekstu: c.state,
      czasNastepnego: stan.czas,
      teraz: c.currentTime,
    });
    if (decyzja.akcja === "stop") {
      stop();
      return;
    }
    if (decyzja.akcja !== "graj") return;
    if (decyzja.pominieto) {
      // po przerwie nie nadrabiamy zaległych uderzeń
      stan = { ...stan, czas: decyzja.czas };
      kolejka = [];
      planowane = [];
    }
    const wynik = ulozUderzenia(stan, ust, c.currentTime + WYPRZEDZENIE);
    stan = wynik.stan;
    for (const z of wynik.zdarzenia) {
      planowane.push({ czas: z.czas, zrodlo: audio.kliknij(z.czas, z.rodzaj) });
      if (z.czesc === 0) kolejka.push(z);
    }
    planowane = planowane.filter((p) => p.czas > c.currentTime - 0.5);
    if (kolejka.length > 400) kolejka.splice(0, kolejka.length - 400);
  }

  function petla() {
    if (!gra) return;
    const c = audio.kontekst();
    const opoznienie = c.outputLatency || c.baseLatency || 0;
    const slychac = c.currentTime - opoznienie;
    let nowe = -1;
    while (kolejka.length > 0 && kolejka[0].czas <= slychac) nowe = kolejka.shift().uderzenie;
    if (nowe >= 0) zaznacz(nowe);
    requestAnimationFrame(petla);
  }

  async function start() {
    if (gra) return;
    gra = true;
    odswiez();
    const c = await audio.wznow();
    if (!gra) return;
    if (c.state !== "running") {
      // cicho: nie pokazujemy „Stop”
      gra = false;
      odswiez();
      ekran.zwolnij("metronom");
      return;
    }
    ctxStartu = c;
    c.onstatechange = sprawdz;
    ekran.trzymaj("metronom");
    stan = { czas: c.currentTime + 0.08, uderzenie: 0, czesc: 0 };
    kolejka = [];
    if (!worker) worker = new Worker("metronom-worker.js");
    worker.onmessage = tick;
    worker.postMessage({ komenda: "start", interwal: INTERWAL });
    tick();
    requestAnimationFrame(petla);
  }

  function stop() {
    if (!gra) return;
    gra = false;
    if (worker) worker.postMessage({ komenda: "stop" });
    for (const p of planowane) {
      try {
        p.zrodlo.stop();
      } catch {
        // już zatrzymane
      }
    }
    planowane = [];
    kolejka = [];
    zaznacz(-1);
    ekran.zwolnij("metronom");
    odswiez();
  }

  // Po zmianie stanu kontekstu i po powrocie do aplikacji: gramy równo dalej albo stajemy.
  async function sprawdz() {
    if (!gra) return;
    if (audio.kontekst().state !== "running") await audio.wznow();
    if (!gra || !stan) return;
    tick();
  }
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) sprawdz();
  });
  window.addEventListener("pageshow", sprawdz);

  function przelacz() {
    if (gra) stop();
    else start();
  }

  function wystukaj() {
    const teraz = performance.now();
    stuki.push(teraz);
    if (stuki.length > 16) stuki = stuki.slice(-16);
    const tempo = tempoZeStukniec(stuki);
    if (tempo !== null) ustawTempo(tempo);
  }

  $("tempo-suwak").addEventListener("input", (e) => ustawTempo(e.target.value));
  $("tempo-minus5").addEventListener("click", () => ustawTempo(ust.tempo - 5));
  $("tempo-minus1").addEventListener("click", () => ustawTempo(ust.tempo - 1));
  $("tempo-plus1").addEventListener("click", () => ustawTempo(ust.tempo + 1));
  $("tempo-plus5").addEventListener("click", () => ustawTempo(ust.tempo + 5));
  $("tempo-pole").addEventListener("input", (e) => {
    const v = Number(e.target.value);
    if (e.target.value !== "" && Number.isFinite(v) && v >= 30 && v <= 240) ustawTempo(v, "pole");
  });
  $("tempo-pole").addEventListener("change", (e) => ustawTempo(e.target.value));
  // Dotknięcie liczy się od razu (bez opóźnienia) i tylko raz: późniejszy click od myszy i palca jest pomijany.
  $("wystukaj").addEventListener("pointerdown", (e) => {
    if (e.isPrimary === false) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    wystukaj();
  });
  $("wystukaj").addEventListener("click", (e) => {
    if (e.detail === 0) wystukaj(); // klawiatura
  });
  $("uderzenia").addEventListener("change", (e) => zmien({ uderzenia: Number(e.target.value) }));
  $("akcent").addEventListener("change", (e) => zmien({ akcent: e.target.checked }));
  $("podzial").addEventListener("change", (e) => zmien({ podzial: Number(e.target.value) }));
  $("start").addEventListener("click", przelacz);

  document.addEventListener("keydown", (e) => {
    if (e.code !== "Space" && e.key !== " ") return;
    if (e.repeat || location.hash !== "#metronom") return;
    const cel = e.target;
    if (cel && cel.closest && cel.closest('input, select, textarea, button, a, [role="button"], [role="tab"]')) return;
    e.preventDefault();
    przelacz();
  });

  zbudujKolka();
  odswiez();
  return { czyGra: () => gra };
}
