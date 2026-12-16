// Start aplikacji: profil i postęp, wygląd, dane, ekrany, router, nagrody.

// Pierwszy: uzupełnia funkcje, których brakuje starszym telefonom, zanim ruszy reszta modułów.
import "./zgodnosc.js";
import * as audio from "./audio.js";
import * as postep from "./postep.js";
import { sprawdzAktualizacje, ustawPaskiSystemu, zarejestrujSw } from "./telefon.js";
import { nasluchuj } from "./zdarzenia.js";
import { el } from "./dom.js";
import { ikona } from "./ikony.js";
import { rysujGryfka } from "./maskotka.js";
import { ustawDzwiekiUI } from "./dzwieki-ui.js";
import { pokazNagrode, okno } from "./ui.js";
import { zarejestruj, uruchomRouter, pokaz, aktualnyEkran, przedZmianaEkranu } from "./widok.js";
import * as mikrofon from "./mikrofon.js";
import { uruchomDopasowanie } from "./dopasuj.js";
import { ekranStart } from "./ekrany/start.js";
import { ekranCwicz, ekranPoznaj } from "./ekrany/cwicz.js";
import { ekranPostepy } from "./ekrany/postepy.js";
import { ekranAkademia } from "./ekrany/akademia.js";
import { ekranyNarzedzi } from "./ekrany/narzedzia.js";
import { ranga, seriaAktualna } from "./postep-rdzen.js";
import { slowoDni } from "./ekrany/start.js";

async function wczytajDane() {
  try {
    const odpowiedz = await fetch("dzwieki.json");
    if (!odpowiedz.ok) return null;
    return await odpowiedz.json();
  } catch {
    return null;
  }
}

const ciemnySystem = typeof matchMedia === "function" ? matchMedia("(prefers-color-scheme: dark)") : null;

function zastosujWyglad() {
  const u = postep.profil().ustawienia;
  const scena = u.motyw === "scena" || (u.motyw === "auto" && ciemnySystem && ciemnySystem.matches);
  if (scena) document.documentElement.dataset.motyw = "scena";
  else delete document.documentElement.dataset.motyw;
  const kolor = getComputedStyle(document.documentElement).getPropertyValue("--tlo").trim();
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta && kolor) meta.setAttribute("content", kolor);
  ustawPaskiSystemu(scena);
  ustawDzwiekiUI(u.dzwiekiUI);
}

function odswiezPasek() {
  const p = postep.profil();
  const dzis = postep.dzis();
  const seria = seriaAktualna(p, dzis);
  document.getElementById("pasek-chipy").replaceChildren(
    el("span", { class: `chip chip-seria${seria === 0 ? " wygasla" : ""}`, title: "Seria dni" }, ikona("plomien"), el("span", { class: "dla-czytnika" }, "Seria: "), `${seria}`, el("span", { class: "dla-czytnika" }, ` ${slowoDni(seria)}`)),
    el("span", { class: "chip chip-punkty liczby", title: ranga(p.punkty).nazwa }, ikona("gwiazda"), el("span", { class: "dla-czytnika" }, "Punkty: "), String(p.punkty)),
    el("a", { class: "awatar", href: "#postepy", "data-kolor": p.kolor, "aria-label": `Profil ${p.imie || "bez imienia"}, postępy` }, (p.imie || "?").slice(0, 1).toUpperCase())
  );
}

function wstawIkony() {
  for (const miejsce of document.querySelectorAll(".ikona-miejsce")) miejsce.replaceWith(ikona(miejsce.dataset.ikona));
  for (const id of ["marka", "marka-boczna"]) {
    const m = document.getElementById(id);
    m.prepend(rysujGryfka({ nastroj: "radosc", rozmiar: 38 }), el("span", { "aria-hidden": "true" }, "Gryf"));
  }
}

async function powitajNowego() {
  const pole = el("input", { type: "text", id: "imie-nowe", maxlength: 30, autocomplete: "given-name", placeholder: "np. Ola" });
  const wynik = await okno({
    tytul: "Cześć! Jestem Gryfek",
    nastroj: "radosc",
    tresc: [
      el("p", {}, "Pomogę Ci poznać gryf gitary i nuty. Za każdą dobrą odpowiedź zbierasz punkty, odznaki i coraz wyższe rangi."),
      el("label", { class: "pole-opis", for: "imie-nowe" }, "Jak masz na imię?"),
      pole,
    ],
    przyciski: [{ tekst: "Zaczynamy", wartosc: true, glowny: true }],
  });
  const imie = pole.value.trim();
  if (wynik !== null || imie) postep.zmienProfil({ imie });
}

async function start() {
  audio.ustawSesje("playback");
  audio.zainstalujWznawianie();
  zarejestrujSw();
  postep.uruchomPostep();
  zastosujWyglad();
  wstawIkony();
  odswiezPasek();

  const dane = await wczytajDane();
  for (const e of ekranyNarzedzi(dane)) zarejestruj(e);
  zarejestruj(ekranStart(dane));
  zarejestruj(ekranCwicz(dane));
  zarejestruj(ekranPoznaj(dane));
  zarejestruj(ekranAkademia(dane));
  // Zmiana profilu lub ustawień: odśwież wygląd i bieżący ekran.
  const odswiezWszystko = () => {
    zastosujWyglad();
    odswiezPasek();
    if (aktualnyEkran() !== "cwicz" && aktualnyEkran() !== "akademia") pokaz();
  };
  zarejestruj(ekranPostepy(dane, odswiezWszystko));

  nasluchuj("postep", odswiezPasek);
  nasluchuj("nagroda", pokazNagrode);
  if (ciemnySystem) ciemnySystem.addEventListener("change", zastosujWyglad);

  // Mikrofon ćwiczeń działa tylko na swoim ekranie; ekran włącza go sam po wejściu.
  przedZmianaEkranu(() => mikrofon.wylacz());
  uruchomDopasowanie(document.getElementById("tresc"));
  uruchomRouter();
  if (postep.nowy()) {
    await powitajNowego();
    odswiezPasek();
    if (aktualnyEkran() === "start") pokaz();
  }
  setTimeout(sprawdzAktualizacje, 2500);
}

start();
