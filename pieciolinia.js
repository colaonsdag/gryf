// Rysowanie pięciolinii z kluczem wiolinowym i nutami (kształty z znaki.js). Nic nie robi przy imporcie.

import { svg } from "./dom.js";
import { KLUCZ, KRZYZYK, BEMOL, GLOWKA } from "./znaki.js";
import { liniePomocnicze, ySrodka } from "./pieciolinia-rdzen.js";

const SZEROKOSC_MIEJSCA = 55;
const POCZATEK_NUT = 50;

// opcje: {nuty: [{pozycja, znak: null|"krzyzyk"|"bemol", klasa?, kolor?}], nazwa, bezNazwy, kolory: "pelne"|"blade"|"brak", podpisy?: string[]}
export function rysujPieciolinie(opcje = {}) {
  const nuty = opcje.nuty || [];
  const szerokosc = POCZATEK_NUT + Math.max(1, nuty.length) * SZEROKOSC_MIEJSCA + 5;
  const podpisy = Array.isArray(opcje.podpisy) ? opcje.podpisy : null;
  const etykieta = opcje.etykieta ||
    (!opcje.bezNazwy && opcje.nazwa ? `Nuta ${opcje.nazwa} na pięciolinii` : "Nuta na pięciolinii");
  const korzen = svg("svg", {
    viewBox: `0 -82 ${szerokosc} ${podpisy ? 162 : 137}`,
    class: "pieciolinia",
    role: "img",
    "aria-label": etykieta,
  });

  for (let i = 0; i < 5; i++) {
    const y = 10 - 10 * i;
    korzen.append(svg("line", { class: "linia", x1: 0, x2: szerokosc, y1: y, y2: y }));
  }
  korzen.append(
    svg("path", { class: "znak", d: KLUCZ.d, "fill-rule": "evenodd", transform: "translate(10 0)" })
  );

  nuty.forEach((nuta, i) => {
    const miejsce = POCZATEK_NUT + i * SZEROKOSC_MIEJSCA;
    const x = miejsce + 15;
    const y = ySrodka(nuta.pozycja);
    for (const p of liniePomocnicze(nuta.pozycja)) {
      const yl = ySrodka(p);
      korzen.append(svg("line", { class: "linia dodana", x1: x - 5, x2: x + GLOWKA.szerokosc + 5, y1: yl, y2: yl }));
    }
    const znak = nuta.znak === "krzyzyk" ? KRZYZYK : nuta.znak === "bemol" ? BEMOL : null;
    if (znak) {
      korzen.append(
        svg("path", { class: "znak", d: znak.d, "fill-rule": "evenodd", transform: `translate(${miejsce} ${y})` })
      );
    }
    const kolorowa = opcje.kolory && opcje.kolory !== "brak" && Number.isInteger(nuta.klasa);
    const glowka = svg("path", {
      class: kolorowa ? `znak glowka-kolor k${nuta.klasa}` : "znak",
      d: GLOWKA.d,
      "fill-rule": "evenodd",
      transform: `translate(${x} ${y})`,
      stroke: kolorowa ? "#17213a" : null,
      "stroke-width": kolorowa ? 0.8 : null,
    });
    if (kolorowa && opcje.kolory === "blade") glowka.style.fillOpacity = "0.55";
    if (nuta.kolor) {
      glowka.style.fill = nuta.kolor;
      glowka.setAttribute("stroke", "#17213a");
      glowka.setAttribute("stroke-width", "0.8");
    }
    korzen.append(glowka);
    const wDol = nuta.pozycja >= 4;
    const xl = wDol ? x + 0.6 : x + GLOWKA.szerokosc - 0.6;
    korzen.append(svg("line", { class: "laska", x1: xl, x2: xl, y1: y, y2: wDol ? y + 35 : y - 35 }));
    if (podpisy && podpisy[i]) korzen.append(svg("text", { class: "podpis-nuty", x: x + GLOWKA.szerokosc / 2, y: 74, "text-anchor": "middle" }, podpisy[i]));
  });
  return korzen;
}
