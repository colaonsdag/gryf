// Ekrany Stroik i Metronom: istniejący kod w nowym układzie, wspólna zakładka „Narzędzia”.

import { zbudujMetronom } from "../metronom.js";
import { zbudujStroik, wylacz as wylaczStroik } from "../stroik.js";

export function ekranyNarzedzi(dane) {
  zbudujMetronom();
  zbudujStroik(dane);
  return [
    {
      id: "stroik",
      zakladka: "narzedzia",
      tytul: "Stroik",
      element: document.getElementById("ekran-stroik"),
      wejdz() {},
      wyjdz() {
        wylaczStroik();
      },
    },
    {
      id: "metronom",
      zakladka: "narzedzia",
      tytul: "Metronom",
      element: document.getElementById("ekran-metronom"),
      wejdz() {},
      wyjdz() {},
    },
  ];
}
