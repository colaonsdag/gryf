// Ikony interfejsu rysowane linią na siatce 24×24. Kolor z currentColor.

import { svg } from "./dom.js";

const KSZTALTY = {
  start: ["M4 11 L12 4 L20 11", "M6 9.5 V20 H18 V9.5", "M10 20 V14 H14 V20"],
  cwicz: ["M14.5 3.5 L20.5 9.5", "M16 5 L9 12", "M19 8 L12 15", "M10.5 10.5 C7 9 4 11 4 14.5 C4 18 6 20 9.5 20 C13 20 15 17 13.5 13.5", "M8.5 15.5 h0.01"],
  narzedzia: ["M12 3 V9", "M9 3 V8 A3 3 0 0 0 15 8 V3", "M12 11 V21", "M9 21 H15"],
  postepy: ["M5 20 V12", "M10 20 V7", "M15 20 V10", "M20 20 V4", "M3 20 H21"],
  stroik: ["M12 3 V9", "M9 3 V8 A3 3 0 0 0 15 8 V3", "M12 11 V21", "M9 21 H15"],
  metronom: ["M8 21 L10.5 3 H13.5 L16 21 Z", "M7 21 H17", "M12 16 L17 6", "M9.5 12 H14.5"],
  wstecz: ["M15 5 L8 12 L15 19"],
  dalej: ["M9 5 L16 12 L9 19"],
  zamknij: ["M6 6 L18 18", "M18 6 L6 18"],
  plus: ["M12 5 V19", "M5 12 H19"],
  glosnik: ["M4 9 H8 L13 5 V19 L8 15 H4 Z", "M16.5 9 A4 4 0 0 1 16.5 15", "M19 6.5 A8 8 0 0 1 19 17.5"],
  ucho: ["M7 9 A5 5 0 0 1 17 9 C17 12 14 13 14 16 A3 3 0 0 1 8.5 17", "M10 9.5 A2 2 0 0 1 14 9.5 C14 11 12 11.5 12 13"],
  nuta: ["M9 18 A2.5 2 0 1 1 9 17.9", "M11.5 18 V5 L18 3.5 V7 L11.5 8.5"],
  pieciolinia: ["M3 6 H21", "M3 10 H21", "M3 14 H21", "M3 18 H21", "M15 15.5 A2 1.6 -20 1 1 15 15.4"],
  gryf: ["M3 8 H21 V16 H3 Z", "M8 8 V16", "M13 8 V16", "M17.5 8 V16", "M10.5 12 h0.01"],
  struny: ["M4 5 V19", "M8 5 V19", "M12 5 V19", "M16 5 V19", "M20 5 V19"],
  kroki: ["M8 4 C10 4 10.5 7 10 9 C9.5 11 6 11 6 8.5 C6 6 6.5 4 8 4 Z", "M7 13 H10", "M16 10 C18 10 18.5 13 18 15 C17.5 17 14 17 14 14.5 C14 12 14.5 10 16 10 Z", "M15 19 H18"],
  kotwica: ["M12 5 A2 2 0 1 1 12 4.9", "M12 7 V20", "M8 11 H16", "M5 14 A7 7 0 0 0 19 14"],
  korona: ["M4 18 L3 7 L8 11 L12 5 L16 11 L21 7 L20 18 Z", "M4 21 H20"],
  plomien: ["M12 3 C13 7 18 9 18 14 A6 6 0 0 1 6 14 C6 11 8 9.5 9 8 C9.5 10 10.5 11 11.5 11 C11 8 11 5.5 12 3 Z"],
  tarcza: ["M12 3 L20 6 V11 C20 16 16.5 19.5 12 21 C7.5 19.5 4 16 4 11 V6 Z", "M8.5 12 L11 14.5 L15.5 9.5"],
  gwiazda: ["M12 3 L14.6 8.6 L20.6 9.3 L16.1 13.4 L17.3 19.4 L12 16.4 L6.7 19.4 L7.9 13.4 L3.4 9.3 L9.4 8.6 Z"],
  piorun: ["M13 2 L5 13.5 H11.5 L10.5 22 L19 10 H12.5 Z"],
  kompas: ["M12 3 A9 9 0 1 1 11.9 3", "M15.5 8.5 L13.4 13.4 L8.5 15.5 L10.6 10.6 Z"],
  medal: ["M8 3 L12 9 L16 3", "M12 21 A6 6 0 1 1 12.01 21", "M12 12.5 V17.5"],
  zegar: ["M12 3 A9 9 0 1 1 11.9 3", "M12 7 V12 L15.5 14"],
  powtorka: ["M4 12 A8 8 0 0 1 18 6.5", "M18 3 V7 H14", "M20 12 A8 8 0 0 1 6 17.5", "M6 21 V17 H10"],
  druk: ["M7 9 V3 H17 V9", "M7 17 H4 V9 H20 V17 H17", "M7 14 H17 V21 H7 Z"],
  pobierz: ["M12 4 V15", "M7 10.5 L12 15.5 L17 10.5", "M5 20 H19"],
  wczytaj: ["M12 16 V5", "M7 9.5 L12 4.5 L17 9.5", "M5 20 H19"],
  ptaszek: ["M5 12.5 L10 17.5 L19 7"],
  krzyzyk: ["M6 6 L18 18", "M18 6 L6 18"],
  ksiezyc: ["M19 14.5 A8 8 0 1 1 9.5 5 A6.5 6.5 0 0 0 19 14.5 Z"],
  slonce: ["M12 8 A4 4 0 1 1 11.99 8", "M12 2 V4", "M12 20 V22", "M2 12 H4", "M20 12 H22", "M4.9 4.9 L6.3 6.3", "M17.7 17.7 L19.1 19.1", "M4.9 19.1 L6.3 17.7", "M17.7 6.3 L19.1 4.9"],
  osoba: ["M12 12 A4 4 0 1 1 12.01 12", "M4.5 21 C5.5 16.5 18.5 16.5 19.5 21"],
  kosz: ["M4 7 H20", "M9 7 V4 H15 V7", "M6.5 7 L7.5 21 H16.5 L17.5 7"],
  klodka: ["M6 11 H18 V21 H6 Z", "M8.5 11 V8 A3.5 3.5 0 0 1 15.5 8 V11"],
  graj: ["M7 4.5 L19 12 L7 19.5 Z"],
  serce: ["M12 20 C5 15 3 11.5 3 8.5 A4.5 4.5 0 0 1 12 6.5 A4.5 4.5 0 0 1 21 8.5 C21 11.5 19 15 12 20 Z"],
};

export function ikona(nazwa, klasa = "ikona-ui") {
  const sciezki = KSZTALTY[nazwa] || KSZTALTY.gwiazda;
  return svg(
    "svg",
    { viewBox: "0 0 24 24", class: klasa, "aria-hidden": "true", focusable: "false" },
    sciezki.map((d) => svg("path", { d }))
  );
}

export const NAZWY_IKON = Object.keys(KSZTALTY);
