// Gryfek: maskotka aplikacji (gryf z mitologii — pół orzeł, pół lew). Rysunek SVG z prostych kształtów.
// nastroj: "radosc" | "zacheta" | "mysli" | "swieto" | "spi". Kolory w style.css (.gryfek-*).

import { svg } from "./dom.js";

const OCZY = {
  otwarte: () => [
    svg("ellipse", { class: "gryfek-bialko", cx: 49, cy: 46, rx: 9, ry: 10 }),
    svg("ellipse", { class: "gryfek-bialko", cx: 71, cy: 46, rx: 9, ry: 10 }),
    svg("circle", { class: "gryfek-zrenica", cx: 51, cy: 48, r: 5 }),
    svg("circle", { class: "gryfek-zrenica", cx: 73, cy: 48, r: 5 }),
    svg("circle", { class: "gryfek-blysk", cx: 53, cy: 45.5, r: 1.8 }),
    svg("circle", { class: "gryfek-blysk", cx: 75, cy: 45.5, r: 1.8 }),
  ],
  wgore: () => [
    svg("ellipse", { class: "gryfek-bialko", cx: 49, cy: 46, rx: 9, ry: 10 }),
    svg("ellipse", { class: "gryfek-bialko", cx: 71, cy: 46, rx: 9, ry: 10 }),
    svg("circle", { class: "gryfek-zrenica", cx: 52, cy: 42, r: 5 }),
    svg("circle", { class: "gryfek-zrenica", cx: 74, cy: 42, r: 5 }),
    svg("circle", { class: "gryfek-blysk", cx: 54, cy: 40, r: 1.8 }),
    svg("circle", { class: "gryfek-blysk", cx: 76, cy: 40, r: 1.8 }),
  ],
  usmiech: () => [
    svg("path", { class: "gryfek-kreska", d: "M41 49 Q49 39 57 49" }),
    svg("path", { class: "gryfek-kreska", d: "M63 49 Q71 39 79 49" }),
  ],
  oczko: () => [
    svg("ellipse", { class: "gryfek-bialko", cx: 49, cy: 46, rx: 9, ry: 10 }),
    svg("circle", { class: "gryfek-zrenica", cx: 51, cy: 48, r: 5 }),
    svg("circle", { class: "gryfek-blysk", cx: 53, cy: 45.5, r: 1.8 }),
    svg("path", { class: "gryfek-kreska", d: "M63 48 Q71 41 79 48" }),
  ],
  sen: () => [
    svg("path", { class: "gryfek-kreska", d: "M41 47 Q49 53 57 47" }),
    svg("path", { class: "gryfek-kreska", d: "M63 47 Q71 53 79 47" }),
  ],
};

const UKLAD = {
  radosc: { oczy: "usmiech", skrzydla: 0, dziob: "otwarty" },
  zacheta: { oczy: "oczko", skrzydla: -1, dziob: "zamkniety" },
  mysli: { oczy: "wgore", skrzydla: 0, dziob: "zamkniety" },
  swieto: { oczy: "usmiech", skrzydla: 2, dziob: "otwarty" },
  spi: { oczy: "sen", skrzydla: 0, dziob: "zamkniety" },
};

function skrzydlo(strona, uniesienie) {
  // strona: -1 lewe, 1 prawe. uniesienie: 0 spoczynek, 1 pół, 2 wysoko; -1 = tylko prawe macha.
  const kat = uniesienie === 2 ? 55 : uniesienie === 1 ? 28 : uniesienie === -1 && strona === 1 ? 40 : 0;
  const x = 60 + strona * 30;
  return svg(
    "g",
    { transform: `translate(${x} 74) rotate(${-strona * kat}) scale(${strona} 1)` },
    svg("path", { class: "gryfek-skrzydlo", d: "M0 0 C10 -6 22 -4 26 6 C20 6 22 12 16 12 C14 17 8 18 4 16 C0 12 -2 6 0 0 Z" }),
    svg("path", { class: "gryfek-pioro", d: "M8 4 C12 6 15 8 16 12 M5 7 C8 9 9 12 10 15" })
  );
}

export function rysujGryfka({ nastroj = "radosc", rozmiar = 96, etykieta = null } = {}) {
  const u = UKLAD[nastroj] || UKLAD.radosc;
  const korzen = svg("svg", {
    viewBox: "0 0 120 120",
    width: rozmiar,
    height: rozmiar,
    class: `gryfek gryfek-${nastroj}`,
    role: etykieta ? "img" : null,
    "aria-label": etykieta,
    "aria-hidden": etykieta ? null : "true",
  });
  // ogon lwa
  korzen.append(
    svg("path", { class: "gryfek-ogon", d: "M86 98 C102 100 108 88 104 78" }),
    svg("path", { class: "gryfek-pedzel", d: "M104 78 C98 74 100 66 106 66 C112 66 114 74 108 80 Z" })
  );
  korzen.append(skrzydlo(-1, u.skrzydla === -1 ? 0 : u.skrzydla), skrzydlo(1, u.skrzydla));
  // tułów i łapki
  korzen.append(
    svg("ellipse", { class: "gryfek-cialo", cx: 60, cy: 82, rx: 30, ry: 26 }),
    svg("ellipse", { class: "gryfek-brzuch", cx: 60, cy: 88, rx: 18, ry: 16 }),
    svg("ellipse", { class: "gryfek-lapa", cx: 47, cy: 106, rx: 8, ry: 5 }),
    svg("ellipse", { class: "gryfek-lapa", cx: 73, cy: 106, rx: 8, ry: 5 })
  );
  // głowa orła z czubkiem piór
  korzen.append(
    svg("path", { class: "gryfek-czub", d: "M52 22 C50 12 56 6 60 4 C60 10 62 14 64 18 C66 10 72 8 76 8 C72 14 72 20 70 24 Z" }),
    svg("circle", { class: "gryfek-glowa", cx: 60, cy: 48, r: 28 }),
    svg("ellipse", { class: "gryfek-policzek", cx: 40, cy: 59, rx: 5, ry: 3.2 }),
    svg("ellipse", { class: "gryfek-policzek", cx: 80, cy: 59, rx: 5, ry: 3.2 })
  );
  korzen.append(...OCZY[u.oczy]());
  if (u.dziob === "otwarty") {
    korzen.append(
      svg("path", { class: "gryfek-dziob", d: "M52 58 C54 53 66 53 68 58 C66 62 62 65 60 70 C58 65 54 62 52 58 Z" }),
      svg("path", { class: "gryfek-dziob-wnetrze", d: "M55 60 C58 62 62 62 65 60 C63 63 61 65 60 67 C59 65 57 63 55 60 Z" })
    );
  } else {
    korzen.append(svg("path", { class: "gryfek-dziob", d: "M52 57 C55 52 65 52 68 57 C66 61 63 64 60 69 C57 64 54 61 52 57 Z" }));
  }
  if (nastroj === "swieto") {
    for (const [x, y, s] of [[14, 30, 1], [104, 26, 0.8], [20, 70, 0.6], [100, 52, 0.7]]) {
      korzen.append(svg("path", { class: "gryfek-iskra", transform: `translate(${x} ${y}) scale(${s})`, d: "M0 -8 L2 -2 L8 0 L2 2 L0 8 L-2 2 L-8 0 L-2 -2 Z" }));
    }
  }
  if (nastroj === "mysli") {
    korzen.append(svg("text", { class: "gryfek-znak", x: 96, y: 30 }, "?"));
  }
  if (nastroj === "spi") {
    korzen.append(svg("text", { class: "gryfek-znak", x: 92, y: 28 }, "z"), svg("text", { class: "gryfek-znak gryfek-znak-maly", x: 102, y: 16 }, "z"));
  }
  return korzen;
}
