// Akademia: rysunki do lekcji (gryf, pięciolinia, Gryfek), animacje pokazów i jedno pytanie dowolnego typu.
// Nic nie robi przy imporcie. Lekcja i Boss składają z tego swoje ekrany.

import { el } from "../dom.js";
import * as audio from "../audio.js";
import { rysujPieciolinie } from "../pieciolinia.js";
import { zbudujGryf } from "../gryf.js";
import { ikona } from "../ikony.js";
import { rysujGryfka } from "../maskotka.js";
import { ruchOgraniczony } from "../ui.js";
import { ocenOdpowiedz, przyciskiNazw, poprawnaOdpowiedz } from "../akademia-rdzen.js";

const KROK_POKAZU_MS = 750;

const miejsceGryfu = (dane, struna, prog) => dane.miejsca.find((m) => m.struna === struna && m.prog === prog) || null;
const zMidi = (dane, midi) => dane.miejsca.find((m) => m.midi === midi) || null;
const naTelefonie = () => typeof matchMedia === "function" && matchMedia("(max-width: 600px)").matches;

// Na telefonie krótki gryf (do V progu) jest czytelniejszy, o ile wszystko, co trzeba pokazać, się na nim mieści.
function opcjeGryfu(zasieg, etykieta, dodatkowe = {}) {
  const zwarty = naTelefonie() && zasieg <= 5;
  return { etykieta, zwarty, progiZwarte: zasieg <= 4 ? 4 : 5, ...dodatkowe };
}

// Nuta z lekcji: liczba midi albo {midi, zapis: "bemol"}.
export function nutaLekcji(n, dane) {
  const midi = typeof n === "number" ? n : n.midi;
  const m = zMidi(dane, midi);
  const bemol = typeof n === "object" && n.zapis === "bemol" && m.pieciolinia_b;
  return { ...(bemol ? m.pieciolinia_b : m.pieciolinia), klasa: m.klasa, midi, nazwa: bemol ? m.nazwa_b : m.nazwa };
}

export function pieciolinia(lista, dane, { nazwy = false, wyroznij = -1, ileNazw = lista.length } = {}) {
  const nuty = lista.map((n) => nutaLekcji(n, dane));
  const etykieta = nazwy ? `Pięciolinia: ${nuty.map((n) => n.nazwa).join(", ")}` : nuty.length === 1 ? "Nuta na pięciolinii" : `${nuty.length} nuty na pięciolinii`;
  return el(
    "div",
    { class: "blok-pieciolinii" },
    rysujPieciolinie({
      nuty: nuty.map((n, i) => ({ ...n, kolor: i === wyroznij ? "var(--zloto)" : undefined })),
      podpisy: nazwy ? nuty.map((n, i) => (i < ileNazw ? n.nazwa : "")) : null,
      etykieta,
      kolory: "brak",
    })
  );
}

function gryfZKropkami(kropki, dane) {
  const ramka = el("div", { class: "gryf-ramka" });
  const zasieg = Math.max(4, ...kropki.map((k) => k.prog));
  const gryf = zbudujGryf(ramka, dane, opcjeGryfu(zasieg, "Gryf gitary"));
  gryf.pokazKropki(kropki.map((k) => ({ miejsce: miejsceGryfu(dane, k.struna, k.prog), litera: k.litera || null })));
  return ramka;
}

// Rysunek kroku: {rodzaj: "gryf", kropki} | {rodzaj: "pieciolinia", nuty, nazwy} | {rodzaj: "maskotka", nastroj}.
export function ilustracja(il, dane) {
  if (!il) return null;
  if (il.rodzaj === "gryf") return gryfZKropkami(il.kropki || [], dane);
  if (il.rodzaj === "pieciolinia") return pieciolinia(il.nuty || [], dane, { nazwy: Boolean(il.nazwy) });
  if (il.rodzaj === "maskotka") return el("div", { class: "ilustracja-maskotka" }, rysujGryfka({ nastroj: il.nastroj || "radosc", rozmiar: 120 }));
  return null;
}

// Pokaz: kolejne miejsca na gryfie albo nuty na pięciolinii, każde z dźwiękiem. Zwraca {element, graj(), zatrzymaj()}.
export function pokaz(animacja, dane) {
  const element = el("div", { class: "pokaz-scena" });
  const czasy = [];
  const zatrzymaj = () => {
    while (czasy.length) clearTimeout(czasy.pop());
    audio.ucisz();
  };
  let krok = () => {};
  if (animacja.rodzaj === "gryf") {
    const miejsca = animacja.kolejno.map((k) => miejsceGryfu(dane, k.struna, k.prog));
    const ramka = el("div", { class: "gryf-ramka" });
    const gryf = zbudujGryf(ramka, dane, opcjeGryfu(Math.max(4, ...miejsca.map((m) => m.prog)), "Gryf gitary: pokaz"));
    element.append(ramka);
    krok = (i) => {
      gryf.pokazKropki(miejsca.slice(0, i + 1).map((m, j) => ({ miejsce: m, rodzaj: j === i ? "neutralna" : "slad", litera: m.nazwa.length <= 3 ? m.nazwa : null, przewin: j === i })));
      if (i >= 0) {
        gryf.blysk(miejsca[i]);
        audio.zagrajDzwiek(miejsca[i].midi, dane.a4);
      }
    };
  } else {
    const nuty = animacja.kolejno;
    krok = (i) => {
      element.replaceChildren(pieciolinia(nuty, dane, { nazwy: true, wyroznij: i, ileNazw: i + 1 }));
      if (i >= 0) audio.zagrajDzwiek(nutaLekcji(nuty[i], dane).midi, dane.a4);
    };
  }
  krok(-1);
  return {
    element,
    graj() {
      zatrzymaj();
      krok(-1);
      animacja.kolejno.forEach((_, i) => czasy.push(setTimeout(() => krok(i), 250 + i * KROK_POKAZU_MS)));
    },
    zatrzymaj,
  };
}

function tekstDomyslny(p) {
  switch (p.typ) {
    case "nazwa":
      return "Jak nazywa się ten dźwięk?";
    case "nuta":
      return "Jaka to nuta?";
    case "dzwiek":
      return "Posłuchaj. Jaki to dźwięk?";
    case "struna":
      return `Dotknij struny ${p.numer}.`;
    case "prog":
      return p.struna === undefined ? `Dotknij progu ${p.prog}.` : `Dotknij progu ${p.prog} na strunie ${p.struna}.`;
    default:
      return "";
  }
}

const POCHWALY = ["Dobrze!", "Świetnie!", "Tak jest!", "Brawo!", "Pięknie!"];

// Jedno pytanie. opcje: {dane, znaki, nr, czas (element zegara albo null), dalej (przycisk), naOdpowiedz(odp, dobrze)}.
// Zwraca {odpowiedz(odp, zrodlo?), zakoncz()}. odpowiedz(null) = koniec czasu.
export function pokazPytanie(kontener, p, opcje) {
  const { dane } = opcje;
  let odpowiedziano = false;
  const naglowek = el("div", { class: "quiz-pytanie" }, el("h2", {}, p.tekst || tekstDomyslny(p)), opcje.czas || null);
  const scena = el("div", { class: "scena-pytania" });
  const odpowiedzi = el("div", { class: "odpowiedzi", role: "group", "aria-label": "Odpowiedzi" });
  const informacja = el("div", { class: "informacja", role: "status", "aria-live": "polite" });
  const dodatkowe = ilustracja(p.ilustracja, dane);
  if (dodatkowe) scena.append(dodatkowe);

  let gryf = null;
  let blokNuty = null;
  const przyciski = new Map();
  const grajPytany = () => {
    audio.ucisz();
    audio.zagrajDzwiek(p.midi, dane.a4);
  };

  if (p.typ === "nazwa" || p.typ === "znajdz" || p.typ === "struna" || p.typ === "prog") {
    const ramka = el("div", { class: "gryf-ramka" });
    const zasieg = p.typ === "nazwa" ? Math.max(4, p.prog) : p.typ === "znajdz" ? p.maxProg : p.typ === "prog" ? Math.max(4, p.prog) : 4;
    const klikany = p.typ !== "nazwa";
    gryf = zbudujGryf(ramka, dane, opcjeGryfu(zasieg, "Gryf gitary", klikany ? { onWybor: (m) => odpowiedz({ struna: m.struna, prog: m.prog }, ramka) } : {}));
    if (p.typ === "nazwa") gryf.ustawKropke(miejsceGryfu(dane, p.struna, p.prog), "neutralna");
    if (p.typ === "znajdz") gryf.ograniczDoStruny(p.struna);
    scena.append(ramka);
  }
  if (p.typ === "nuta") {
    blokNuty = el("div", { class: "nuta-pytania" }, pieciolinia([p.zapis ? { midi: p.midi, zapis: p.zapis } : p.midi], dane));
    scena.append(blokNuty);
  }
  if (p.typ === "dzwiek") {
    scena.append(el("button", { type: "button", class: "duzy przycisk-sluchaj", onclick: grajPytany }, ikona("glosnik"), "Posłuchaj"));
  }
  if (p.typ === "nazwa" || p.typ === "nuta" || p.typ === "dzwiek") {
    for (const { klasa, przycisk } of przyciskiNazw(p, opcje.znaki, dane)) {
      const b = el("button", { type: "button", class: `odpowiedz k${klasa}`, onclick: (e) => odpowiedz(klasa, e.currentTarget) }, przycisk);
      przyciski.set(klasa, b);
      odpowiedzi.append(b);
    }
    odpowiedzi.classList.toggle("duzo", przyciski.size > 7);
  }
  if (p.typ === "wybor") {
    odpowiedzi.classList.add("odpowiedzi-tekst");
    p.opcje.forEach((tekst, i) => {
      const b = el("button", { type: "button", class: "odpowiedz odpowiedz-wybor", onclick: (e) => odpowiedz(i, e.currentTarget) }, tekst);
      przyciski.set(i, b);
      odpowiedzi.append(b);
    });
  }

  informacja.replaceChildren(
    rysujGryfka({ nastroj: "mysli", rozmiar: 56 }),
    el("div", { class: "teksty" }, el("strong", {}, "Twoja kolej"), el("span", {}, opcje.podpowiedz || "Wybierz odpowiedź."))
  );
  kontener.replaceChildren(...[naglowek, scena.childElementCount ? scena : null, odpowiedzi, informacja].filter(Boolean));
  if (p.typ === "dzwiek") grajPytany();

  function odpowiedz(odp, zrodlo = null) {
    if (odpowiedziano) return;
    odpowiedziano = true;
    const dobrze = ocenOdpowiedz(p, odp, dane);
    // Klucz przycisku, który jest dobrą odpowiedzią.
    const dobryPrzycisk = p.typ === "wybor" ? p.dobra : przyciskiNazw(p, true, dane).find((x) => ocenOdpowiedz(p, x.klasa, dane));
    for (const [klucz, b] of przyciski) {
      b.disabled = true;
      if (klucz === (p.typ === "wybor" ? dobryPrzycisk : dobryPrzycisk && dobryPrzycisk.klasa)) b.classList.add("poprawna");
      else if (klucz === odp) b.classList.add("bledna");
    }
    if (gryf) {
      gryf.zablokuj(true);
      const klik = odp && typeof odp === "object" ? miejsceGryfu(dane, odp.struna, odp.prog) : null;
      let wzor = null;
      if (p.typ === "nazwa") wzor = miejsceGryfu(dane, p.struna, p.prog);
      else if (p.typ === "znajdz") wzor = dobrze ? klik : dane.miejsca.find((m) => m.struna === p.struna && m.prog <= p.maxProg && m.klasa === p.klasa);
      else if (p.typ === "prog") wzor = dobrze ? klik : miejsceGryfu(dane, p.struna ?? (klik ? klik.struna : 1), p.prog);
      else if (p.typ === "struna") wzor = dobrze ? klik : miejsceGryfu(dane, p.numer, 0);
      if (wzor) {
        gryf.ustawKropke(wzor, "dobrze", p.typ === "nazwa" || p.typ === "znajdz" ? wzor.nazwa : null);
        gryf.blysk(wzor);
      }
      if (!dobrze && klik) gryf.zaznacz(klik, "zle");
      if (wzor && (p.typ === "nazwa" || p.typ === "znajdz")) {
        audio.ucisz();
        audio.zagrajDzwiek(wzor.midi, dane.a4);
      }
    }
    if (blokNuty) {
      blokNuty.replaceChildren(pieciolinia([p.zapis ? { midi: p.midi, zapis: p.zapis } : p.midi], dane, { nazwy: true }));
      grajPytany();
    }
    const tekstDobrej = poprawnaOdpowiedz(p, dane);
    const koniecCzasu = odp === null;
    const komentarz = dobrze ? p.wyjasnienie || null : `Dobra odpowiedź: ${tekstDobrej}.${p.wyjasnienie && !koniecCzasu ? ` ${p.wyjasnienie}` : ""}`;
    const tytul = dobrze ? POCHWALY[(opcje.nr || 0) % POCHWALY.length] : koniecCzasu ? "Czas minął" : "Prawie";
    informacja.className = `informacja ${dobrze ? "dobrze" : "zle"}`;
    informacja.replaceChildren(
      rysujGryfka({ nastroj: dobrze ? "radosc" : "zacheta", rozmiar: 56 }),
      el("div", { class: "teksty" }, el("strong", {}, tytul), komentarz ? el("span", {}, komentarz) : null),
      el(
        "div",
        { class: "informacja-przyciski" },
        p.typ === "dzwiek" ? el("button", { type: "button", class: "ikonowy", "aria-label": "Posłuchaj jeszcze raz", onclick: grajPytany }, ikona("powtorka")) : null,
        opcje.dalej || null
      )
    );
    // Na telefonie ocena bywa pod krawędzią ekranu: pokaż ją.
    if (typeof informacja.scrollIntoView === "function") informacja.scrollIntoView({ block: "nearest", behavior: ruchOgraniczony() ? "auto" : "smooth" });
    opcje.naOdpowiedz(odp, dobrze, zrodlo);
  }

  return {
    odpowiedz,
    zakoncz() {
      audio.ucisz();
    },
  };
}
