// Strona główna: zakładki w adresie, wczytanie danych, uruchomienie modułów.

import { zbudujMetronom } from "./metronom.js";
import { zbudujStroik, wylacz as wylaczStroik } from "./stroik.js";
import { zbudujQuizy } from "./quizy.js";
import { zbudujPoznaj } from "./poznaj.js";
import * as audio from "./audio.js";
import { zarejestrujSw } from "./telefon.js";

const ZAKLADKI = ["metronom", "stroik", "quizy", "gryf"];
const STARTOWA = "quizy";
let poprzednia = null;

function aktualna() {
  const nazwa = location.hash.slice(1);
  return ZAKLADKI.includes(nazwa) ? nazwa : null;
}

function pokazZakladke() {
  let nazwa = aktualna();
  if (nazwa === null) {
    history.replaceState(null, "", `#${STARTOWA}`);
    nazwa = STARTOWA;
  }
  if (poprzednia === "stroik" && nazwa !== "stroik") wylaczStroik();
  for (const z of ZAKLADKI) {
    const panel = document.getElementById(`panel-${z}`);
    const link = document.getElementById(`zakl-${z}`);
    const wybrana = z === nazwa;
    panel.hidden = !wybrana;
    link.setAttribute("aria-selected", wybrana ? "true" : "false");
    if (wybrana) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
  poprzednia = nazwa;
}

async function wczytajDane() {
  try {
    const odpowiedz = await fetch("dzwieki.json");
    if (!odpowiedz.ok) return null;
    return await odpowiedz.json();
  } catch {
    return null;
  }
}

async function start() {
  audio.ustawSesje("playback");
  audio.zainstalujWznawianie();
  zarejestrujSw();
  zbudujMetronom();
  window.addEventListener("hashchange", pokazZakladke);
  pokazZakladke();
  const dane = await wczytajDane();
  zbudujStroik(dane);
  zbudujQuizy(document.getElementById("panel-quizy"), dane);
  zbudujPoznaj(document.getElementById("panel-gryf"), dane);
}

start();
