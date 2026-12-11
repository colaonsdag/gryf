// Rysowanie gryfu (SVG): progi 0-12, siodełko po lewej, struna 1 u góry (albo pionowo: siodełko u góry,
// struna 1 po prawej). Nic nie robi przy imporcie.

import { svg } from "./dom.js";

export const PROGI = 12;
const WYSOKOSC = 248;
const LEWA = 28; // miejsce na numery strun
const X_SIODELKA = 60;
const DLUGOSC = 900; // długość menzury w jednostkach rysunku
const GORA = 12;
const WIERSZ = 34;
const GRUBOSC_STRUN = { 1: 1.4, 2: 1.8, 3: 2.2, 4: 3.2, 5: 4, 6: 5 };
const KROPKI_ORIENTACYJNE = [3, 5, 7, 9, 12];
let licznikRysunkow = 0;

// Kolor mapy opanowania: brak ćwiczeń → nic, słabo → koral, średnio → złoto, dobrze → zieleń.
export function kolorMapy(wartosc) {
  if (wartosc === null || wartosc === undefined) return null;
  if (wartosc < 0.3) return "#f0604d";
  if (wartosc < 0.6) return "#f5b82e";
  if (wartosc < 0.85) return "#8fcf5a";
  return "#22b573";
}

// Geometria pełna (progi 0-12), zwarta (progi 0-4, na wąski ekran telefonu)
// i pionowa (progi 0-12 obrócone jak na diagramie akordów, na telefon trzymany pionowo).
const GEO_PELNA = { progi: PROGI, lewa: LEWA, siodelko: X_SIODELKA, dlugosc: DLUGOSC, gora: GORA, wiersz: WIERSZ, wysokosc: WYSOKOSC, klasa: "gryf" };
const GEO_ZWARTA = { progi: 4, lewa: 20, siodelko: 54, dlugosc: 500, gora: 6, wiersz: 36, wysokosc: 252, klasa: "gryf gryf-zwarty" };
const GEO_PION = { progi: PROGI, lewa: 30, siodelko: 52, dlugosc: 600, gora: 8, wiersz: 46, wysokosc: 8 + 46 * 6 + 34, klasa: "gryf gryf-pion" };

// Pionowy gryf na wąskim, wysokim ekranie (telefon trzymany pionowo).
export function czyPion() {
  return typeof matchMedia === "function" && matchMedia("(max-width: 600px) and (orientation: portrait)").matches;
}

// Pozycja progu n: odstępy maleją jak na prawdziwym gryfie (1 - 2^(-n/12)).
export function xProgu(n, dlugosc = DLUGOSC, siodelko = X_SIODELKA) {
  return siodelko + dlugosc * (1 - 2 ** (-n / 12)) * 2;
}

function granicePola(prog, g = GEO_PELNA) {
  return prog === 0 ? [4, g.siodelko - 6] : [xProgu(prog - 1, g.dlugosc, g.siodelko), xProgu(prog, g.dlugosc, g.siodelko)];
}

// Nazwy modułu widoczne także tam, gdzie funkcja ma własne lokalne wersje z geometrią.
const xPr = xProgu;
const granice = granicePola;

// opcje: onWybor(miejsce), opis(miejsce), pokazNazwy, etykieta, zwarty
export function zbudujGryf(kontener, dane, opcje = {}) {
  const pion = Boolean(opcje.pion) && !opcje.zwarty;
  const g = opcje.zwarty ? { ...GEO_ZWARTA, progi: opcje.progiZwarte || GEO_ZWARTA.progi } : pion ? GEO_PION : GEO_PELNA;
  const GORA = g.gora;
  const WIERSZ = g.wiersz;
  const PROGI = g.progi;
  const LEWA = g.lewa;
  const X_SIODELKA = g.siodelko;
  const xProgu = (n) => xPr(n, g.dlugosc, g.siodelko);
  const granicePola = (prog) => granice(prog, g);
  const srodekPola = (struna, prog) => {
    const [a, b] = granicePola(prog);
    return { x: (a + b) / 2, y: GORA + WIERSZ * (struna - 0.5) };
  };
  const miejsca = new Map();
  for (const m of dane.miejsca) miejsca.set(`${m.struna}-${m.prog}`, m);
  const opis = opcje.opis || ((m) => `struna ${m.struna}, próg ${m.prog}`);
  const klikalny = typeof opcje.onWybor === "function";
  let ograniczenie = null;
  let zablokowany = false;
  let pokazNazwy = Boolean(opcje.pokazNazwy);
  let kolory = opcje.kolory || "brak";
  let fokus = { struna: 1, prog: 0 };

  const szerokosc = xProgu(PROGI) + 6 + LEWA + 8;
  const korzen = svg("svg", {
    // Obrót o 90° w prawo: (x, y) → (−y, x). Siodełko u góry, struna 1 po prawej.
    viewBox: opcje.wycinek || (pion ? `${-g.wysokosc} ${-LEWA} ${g.wysokosc} ${szerokosc}` : `${-LEWA} 0 ${szerokosc} ${g.wysokosc}`),
    class: g.klasa,
    role: klikalny ? "group" : "img",
    "aria-label": opcje.etykieta || "Gryf gitary",
  });
  // Wszystko poza definicjami trafia do „rysunku”, który w trybie pionowym jest obrócony.
  const rysunek = svg("g", pion ? { transform: "rotate(90)" } : {});
  // Napis zawsze czytelny: w pionie obrócony z powrotem wokół środka (cx, cy).
  const napis = (atrybuty, tekst, cx, cy) => svg("text", pion ? { ...atrybuty, transform: `rotate(-90 ${cx} ${cy})` } : atrybuty, tekst);
  const wysokoscPol = WIERSZ * 6;
  const nr = ++licznikRysunkow;
  const id = (nazwa) => `${nazwa}-${nr}`;
  const koniec = xProgu(PROGI) + 6;

  // Materiały: palisander z usłojeniem, perłowe znaczniki.
  korzen.append(
    svg(
      "defs",
      {},
      svg(
        "linearGradient",
        { id: id("drewno"), x1: 0, y1: 0, x2: 0, y2: 1 },
        svg("stop", { offset: "0", "stop-color": "#2e1912" }),
        svg("stop", { offset: "0.18", "stop-color": "#4a2a1e" }),
        svg("stop", { offset: "0.5", "stop-color": "#563223" }),
        svg("stop", { offset: "0.82", "stop-color": "#46281c" }),
        svg("stop", { offset: "1", "stop-color": "#2a1610" })
      ),
      svg(
        "radialGradient",
        { id: id("perla"), cx: 0.35, cy: 0.3, r: 0.75 },
        svg("stop", { offset: "0", "stop-color": "#ffffff" }),
        svg("stop", { offset: "0.45", "stop-color": "#efe7f4" }),
        svg("stop", { offset: "0.8", "stop-color": "#c9d8e4" }),
        svg("stop", { offset: "1", "stop-color": "#a9b7c4" })
      ),
      svg(
        "pattern",
        { id: id("sloje"), width: 220, height: 24, patternUnits: "userSpaceOnUse" },
        svg("path", { d: "M0 6 C60 3 120 9 220 5 M0 15 C80 18 140 12 220 16 M0 21 C50 20 160 23 220 20", fill: "none", stroke: "rgb(255 220 190 / 6%)", "stroke-width": 1.2 })
      )
    )
  );
  korzen.append(rysunek);
  rysunek.append(
    svg("rect", { class: "glowka-gryfu", x: 0, y: GORA, width: X_SIODELKA, height: wysokoscPol, fill: "#24130d" }),
    svg("rect", { class: "podstrunnica", x: X_SIODELKA, y: GORA, width: koniec - X_SIODELKA, height: wysokoscPol, fill: `url(#${id("drewno")})`, rx: 2 }),
    svg("rect", { x: X_SIODELKA, y: GORA, width: koniec - X_SIODELKA, height: wysokoscPol, fill: `url(#${id("sloje")})` })
  );
  const perla = (cx, cy, r) => svg("circle", { class: "kropka-orient", cx, cy, r, fill: `url(#${id("perla")})` });
  for (const n of KROPKI_ORIENTACYJNE.filter((k) => k <= PROGI)) {
    const cx = (xProgu(n - 1) + xProgu(n)) / 2;
    if (n === 12) rysunek.append(perla(cx, GORA + 2 * WIERSZ, 7.5), perla(cx, GORA + 4 * WIERSZ, 7.5));
    else rysunek.append(perla(cx, GORA + 3 * WIERSZ, 8));
  }
  for (let n = 1; n <= PROGI; n++) {
    const x = xProgu(n);
    rysunek.append(
      svg("line", { class: "prog-cien", x1: x + 2, x2: x + 2, y1: GORA, y2: GORA + wysokoscPol }),
      svg("line", { class: "prog", x1: x, x2: x, y1: GORA - 1, y2: GORA + wysokoscPol + 1, stroke: "#c3c8d0", "stroke-width": 4 }),
      svg("line", { x1: x - 0.8, x2: x - 0.8, y1: GORA, y2: GORA + wysokoscPol, stroke: "#f4f6f9", "stroke-width": 1.2 })
    );
  }
  rysunek.append(svg("rect", { class: "siodelko", x: X_SIODELKA - 5, y: GORA - 3, width: 10, height: wysokoscPol + 6, rx: 2 }));
  const linieStrun = new Map();
  for (let s = 1; s <= 6; s++) {
    const y = GORA + WIERSZ * (s - 0.5);
    const gruba = s >= 4;
    const grupa = svg("g", { class: "struna-grupa" });
    linieStrun.set(s, grupa);
    rysunek.append(grupa);
    grupa.append(
      svg("line", {
        x1: 4,
        x2: xProgu(PROGI) + 6,
        y1: y + GRUBOSC_STRUN[s] * 0.7,
        y2: y + GRUBOSC_STRUN[s] * 0.7,
        stroke: "rgb(0 0 0 / 40%)",
        "stroke-width": GRUBOSC_STRUN[s],
      }),
      svg("line", {
        class: gruba ? "struna struna-gruba" : "struna struna-cienka",
        x1: 4,
        x2: xProgu(PROGI) + 6,
        y1: y,
        y2: y,
        "stroke-width": GRUBOSC_STRUN[s],
      })
    );
    if (gruba) {
      grupa.append(
        svg("line", {
          class: "struna-nawoj",
          x1: 4,
          x2: xProgu(PROGI) + 6,
          y1: y,
          y2: y,
          "stroke-width": GRUBOSC_STRUN[s],
          "stroke-dasharray": "1.5 2.5",
        })
      );
    }
  }
  for (let s = 1; s <= 6; s++) {
    const y = GORA + WIERSZ * (s - 0.5);
    rysunek.append(napis({ class: "numer-struny", x: -LEWA / 2, y: y + 6, "text-anchor": "middle" }, String(s), -LEWA / 2, y));
  }
  for (let p = 0; p <= PROGI; p++) {
    const [a, b] = granicePola(p);
    rysunek.append(
      napis({ class: KROPKI_ORIENTACYJNE.includes(p) ? "numer-progu znaczony" : "numer-progu", x: (a + b) / 2, y: GORA + wysokoscPol + 23, "text-anchor": "middle" }, String(p), (a + b) / 2, GORA + wysokoscPol + 18)
    );
  }

  const warstwaMapy = svg("g", { class: "warstwa-mapy" });
  rysunek.append(warstwaMapy);
  const warstwaNazw = svg("g", { class: "warstwa-nazw" });
  const warstwaKropek = svg("g", { class: "warstwa-kropek" });
  const warstwaPol = svg("g", { class: "warstwa-pol" });
  rysunek.append(warstwaPol, warstwaNazw, warstwaKropek);

  const pola = new Map();
  if (klikalny) {
    for (let s = 1; s <= 6; s++) {
      for (let p = 0; p <= PROGI; p++) {
        const m = miejsca.get(`${s}-${p}`);
        const [a, b] = granicePola(p);
        const pole = svg("rect", {
          class: "pole",
          x: a,
          y: GORA + WIERSZ * (s - 1),
          width: b - a,
          height: WIERSZ,
          role: "button",
          tabindex: -1,
          "aria-label": opis(m),
          "data-struna": s,
          "data-prog": p,
        });
        pola.set(`${s}-${p}`, pole);
        warstwaPol.append(pole);
      }
    }
  }

  function wlaczone(s, p) {
    if (!klikalny || zablokowany) return false;
    return ograniczenie === null || s === ograniczenie;
  }

  function odswiezDostepnosc() {
    if (!klikalny) return;
    if (!wlaczone(fokus.struna, fokus.prog)) {
      fokus = { struna: ograniczenie === null ? 1 : ograniczenie, prog: 0 };
    }
    for (const [klucz, pole] of pola) {
      const [s, p] = klucz.split("-").map(Number);
      const wl = wlaczone(s, p);
      pole.classList.toggle("pole-wylaczone", !wl);
      if (wl) pole.removeAttribute("aria-disabled");
      else pole.setAttribute("aria-disabled", "true");
      const tu = wl && s === fokus.struna && p === fokus.prog;
      pole.setAttribute("tabindex", tu ? "0" : "-1");
    }
  }

  function ustawFokus(s, p, przenies) {
    fokus = { struna: s, prog: p };
    odswiezDostepnosc();
    if (przenies) pola.get(`${s}-${p}`).focus();
  }

  function wybierz(s, p) {
    if (!wlaczone(s, p)) return;
    ustawFokus(s, p, false);
    opcje.onWybor(miejsca.get(`${s}-${p}`));
  }

  if (klikalny) {
    // Dotknięcie liczy się raz: po obsłużonym pointerdown następny click jest pomijany.
    let obsluzonoPointer = false;
    korzen.addEventListener("pointerdown", (e) => {
      obsluzonoPointer = false;
      const pole = e.target.closest ? e.target.closest(".pole") : null;
      if (!pole) return;
      if (e.pointerType === "mouse" && e.button !== 0) return;
      if (!wlaczone(Number(pole.getAttribute("data-struna")), Number(pole.getAttribute("data-prog")))) return;
      wybierz(Number(pole.getAttribute("data-struna")), Number(pole.getAttribute("data-prog")));
      obsluzonoPointer = true;
    });
    korzen.addEventListener("pointercancel", () => {
      obsluzonoPointer = false;
    });
    korzen.addEventListener("click", (e) => {
      if (obsluzonoPointer) {
        obsluzonoPointer = false;
        return;
      }
      const pole = e.target.closest ? e.target.closest(".pole") : null;
      if (!pole) return;
      wybierz(Number(pole.getAttribute("data-struna")), Number(pole.getAttribute("data-prog")));
    });
    korzen.addEventListener("keydown", (e) => {
      const pole = e.target.closest ? e.target.closest(".pole") : null;
      if (!pole) return;
      const s = Number(pole.getAttribute("data-struna"));
      const p = Number(pole.getAttribute("data-prog"));
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        wybierz(s, p);
        return;
      }
      const kierunki = pion
        ? { ArrowDown: [0, 1], ArrowUp: [0, -1], ArrowLeft: [1, 0], ArrowRight: [-1, 0] }
        : { ArrowRight: [0, 1], ArrowLeft: [0, -1], ArrowUp: [-1, 0], ArrowDown: [1, 0] };
      const k = kierunki[e.key];
      if (!k) return;
      e.preventDefault();
      let ns = s + k[0];
      let np = p + k[1];
      while (ns >= 1 && ns <= 6 && np >= 0 && np <= PROGI) {
        if (wlaczone(ns, np)) {
          ustawFokus(ns, np, true);
          break;
        }
        ns += k[0];
        np += k[1];
      }
    });
    odswiezDostepnosc();
  }

  function rysujNazwy() {
    warstwaNazw.replaceChildren();
    if (!pokazNazwy) return;
    for (const m of dane.miejsca) {
      if (m.nazwa_b !== null || m.prog > PROGI) continue;
      const { x, y } = srodekPola(m.struna, m.prog);
      const tlo = svg("circle", { class: `etykieta-tlo k${m.klasa}`, cx: x, cy: y, r: 13 });
      if (kolory !== "brak") tlo.style.fill = `var(--k${m.klasa})`;
      if (kolory === "blade") tlo.style.fillOpacity = "0.45";
      warstwaNazw.append(
        tlo,
        napis({ class: kolory !== "brak" && [8, 9, 10].includes(m.klasa) ? "etykieta-tekst na-ciemnym" : "etykieta-tekst", x, y: y + 5, "text-anchor": "middle" }, m.nazwa, x, y)
      );
    }
  }
  rysujNazwy();

  const kropki = new Map();
  function kropka(klucz, m, rodzaj, promien, litera = null) {
    const stara = kropki.get(klucz);
    if (stara) stara.remove();
    kropki.delete(klucz);
    if (!m || m.prog > PROGI) return;
    const { x, y } = srodekPola(m.struna, m.prog);
    const nowa = svg("g", {
      class: "kropka-nowa",
      role: klikalny ? null : "img",
      "aria-label": klikalny ? null : opis(m),
      "aria-hidden": klikalny ? "true" : null,
    });
    const kolo = svg("circle", { class: `kropka-odp kropka-${rodzaj || "neutralna"}`, cx: x, cy: y, r: promien });
    nowa.append(kolo);
    if (litera) nowa.append(napis({ class: "kropka-litera", x, y: y + 4.5, "text-anchor": "middle" }, litera, x, y));
    warstwaKropek.append(nowa);
    kropki.set(klucz, nowa);
  }

  kontener.append(korzen);

  return {
    element: korzen,
    pokazNazwy(wartosc) {
      pokazNazwy = Boolean(wartosc);
      rysujNazwy();
    },
    ustawKropke(m, rodzaj, litera = null) {
      kropka("glowna", m, rodzaj, 14, litera);
    },
    zaznacz(m, rodzaj, litera = null) {
      kropka("druga", m, rodzaj, 11, litera);
    },
    // Wiele kropek naraz (rysunki w lekcjach): [{miejsce, rodzaj?, litera?}]. Zastępuje poprzednie z tej listy.
    pokazKropki(lista) {
      for (const k of [...kropki.keys()]) if (k.startsWith("lista-")) kropka(k, null);
      lista.forEach((x, i) => kropka(`lista-${i}`, x.miejsce, x.rodzaj || "neutralna", 13, x.litera || null));
    },
    wyczysc() {
      for (const k of kropki.values()) k.remove();
      kropki.clear();
    },
    ustawKolory(wartosc) {
      kolory = wartosc;
      rysujNazwy();
    },
    // Struna drga po zagraniu dźwięku.
    blysk(m) {
      const g = m && linieStrun.get(m.struna);
      if (!g) return;
      g.classList.remove("drga");
      void g.getBoundingClientRect();
      g.classList.add("drga");
    },
    // wartosc(miejsce) -> 0..1 albo null; null wyłącza mapę.
    pokazMape(wartosc) {
      warstwaMapy.replaceChildren();
      if (!wartosc) return;
      for (const m of dane.miejsca) {
        if (m.prog > PROGI) continue;
        const kolor = kolorMapy(wartosc(m));
        if (!kolor) continue;
        const [a, b] = granicePola(m.prog);
        const pole = svg("rect", { class: "mapa-pole", x: a + 3, y: GORA + WIERSZ * (m.struna - 1) + 4, width: b - a - 6, height: WIERSZ - 8, rx: 7, fill: kolor, "fill-opacity": 0.85 });
        warstwaMapy.append(pole);
      }
    },
    ograniczDoStruny(numer) {
      ograniczenie = numer;
      odswiezDostepnosc();
    },
    zablokuj(wartosc) {
      zablokowany = Boolean(wartosc);
      korzen.classList.toggle("zablokowany", zablokowany);
      odswiezDostepnosc();
    },
  };
}
