// Usługa postępu: trzyma dokument z profilami, stosuje zgłoszenia przez silnik i zapisuje.
// Po każdej zmianie ogłasza „postep”, a każdą nagrodę osobno jako „nagroda”.

import { zglos } from "./zdarzenia.js";
import { wczytajDokument, zapiszDokument, poprosOTrwalosc } from "./magazyn.js";
import { nowyProfil, poprawProfil, eksportuj, importuj as importujKopie, KOLORY_PROFILU } from "./magazyn-rdzen.js";
import { kluczDnia, zastosujOdpowiedz, zastosujUkonczenie, wagaPowtorki } from "./postep-rdzen.js";

let dokument = null;
let trwalyZapis = false;
let nowyDokument = false;
let zegar = () => new Date();

export function uruchomPostep(teraz = () => new Date()) {
  zegar = teraz;
  const w = wczytajDokument(teraz().getTime());
  dokument = w.dokument;
  trwalyZapis = w.trwaly;
  nowyDokument = w.nowy;
  if (trwalyZapis) {
    zapiszDokument(dokument);
    poprosOTrwalosc();
  }
  return profil();
}

export const dzis = () => kluczDnia(zegar());
export const trwaly = () => trwalyZapis;
// Pierwsze uruchomienie na tym urządzeniu (nie było jeszcze zapisu).
export const nowy = () => nowyDokument;
export const profil = () => dokument.profile[dokument.aktywny];
export const profile = () => Object.values(dokument.profile);

function zatwierdz(nowy, nagrody = []) {
  dokument.profile[nowy.id] = nowy;
  if (trwalyZapis && !zapiszDokument(dokument)) trwalyZapis = false;
  zglos("postep", { profil: nowy });
  for (const n of nagrody) zglos("nagroda", n);
}

// Zwraca punkty za tę odpowiedź.
export function zglosOdpowiedz({ umiejetnosc, dobrze, czasMs, trudnosc, seria, zrodlo }) {
  const w = zastosujOdpowiedz(profil(), { umiejetnosc, dobrze, czasMs, trudnosc, seria, dzis: dzis() });
  zatwierdz(w.profil, w.nagrody);
  zglos("odpowiedz", { umiejetnosc, dobrze, punkty: w.punkty, zrodlo });
  return w.punkty;
}

export function zglosUkonczenie(ukonczenie) {
  const w = zastosujUkonczenie(profil(), { ...ukonczenie, dzis: dzis() });
  zatwierdz(w.profil, w.nagrody);
  return { premia: w.premia, nagrody: w.nagrody };
}

export function ustawienie(nazwa, wartosc) {
  const p = structuredClone(profil());
  p.ustawienia[nazwa] = wartosc;
  zatwierdz(poprawProfil(p, p.id));
}

export function zmienProfil(zmiany) {
  const p = { ...structuredClone(profil()), ...zmiany };
  zatwierdz(poprawProfil(p, p.id));
}

export function wagaDla(klucz) {
  return wagaPowtorki(profil().umiejetnosci[klucz], dzis());
}

function noweId() {
  let n = Object.keys(dokument.profile).length + 1;
  while (dokument.profile[`p${n}`]) n++;
  return `p${n}`;
}

export function dodajProfil(imie, kolor = KOLORY_PROFILU[Object.keys(dokument.profile).length % KOLORY_PROFILU.length]) {
  const p = nowyProfil({ id: noweId(), imie, kolor, teraz: zegar().getTime() });
  dokument.aktywny = p.id;
  zatwierdz(p);
  return p;
}

export function przelaczProfil(id) {
  if (!dokument.profile[id]) return;
  dokument.aktywny = id;
  zatwierdz(dokument.profile[id]);
}

export function usunProfil(id) {
  if (!dokument.profile[id] || Object.keys(dokument.profile).length < 2) return false;
  delete dokument.profile[id];
  if (dokument.aktywny === id) dokument.aktywny = Object.keys(dokument.profile)[0];
  zatwierdz(profil());
  return true;
}

export const eksport = () => eksportuj(profil(), zegar().getTime());

// Wczytana kopia zastępuje aktywny profil (zachowuje jego miejsce na liście).
export function importuj(tekst) {
  const w = importujKopie(tekst);
  if (!w.ok) return w;
  const id = dokument.aktywny;
  zatwierdz({ ...w.profil, id });
  return { ok: true };
}
