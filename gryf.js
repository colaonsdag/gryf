// Rysowanie gryfu (SVG): progi 0-12, siodełko po lewej, struna 1 u góry. Nic nie robi przy imporcie.

import { svg } from "./dom.js";

export const PROGI = 12;
const WYSOKOSC = 248;
const LEWA = 28; // miejsce na numery strun
const X_SIODELKA = 60;
const DLUGOSC = 900; // długość menzury w jednostkach rysunku
const GORA = 12;
const WIERSZ = 34;
const GRUBOSC_STRUN = { 1: 1.4, 2: 1.8, 3: 2.2, 4: 3.2, 5: 4, 6: 5 };
const KROPKI_ORIENTACYJNE = [5, 7, 9, 12];

// Geometria pełna (progi 0-12) i zwarta (progi 0-4, na wąski ekran telefonu).
const GEO_PELNA = { progi: PROGI, lewa: LEWA, siodelko: X_SIODELKA, dlugosc: DLUGOSC, gora: GORA, wiersz: WIERSZ, wysokosc: WYSOKOSC, klasa: "gryf" };
const GEO_ZWARTA = { progi: 4, lewa: 20, siodelko: 54, dlugosc: 500, gora: 6, wiersz: 36, wysokosc: 252, klasa: "gryf gryf-zwarty" };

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
  const g = opcje.zwarty ? GEO_ZWARTA : GEO_PELNA;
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
  let fokus = { struna: 1, prog: 0 };

  const korzen = svg("svg", {
    viewBox: opcje.wycinek || `${-LEWA} 0 ${xProgu(PROGI) + 6 + LEWA + 8} ${g.wysokosc}`,
    class: g.klasa,
    role: klikalny ? "group" : "img",
    "aria-label": opcje.etykieta || "Gryf gitary",
  });
  const wysokoscPol = WIERSZ * 6;

  korzen.append(
    svg("rect", { class: "glowka-gryfu", x: 0, y: GORA, width: X_SIODELKA, height: wysokoscPol }),
    svg("rect", { class: "podstrunnica", x: X_SIODELKA, y: GORA, width: xProgu(PROGI) + 6 - X_SIODELKA, height: wysokoscPol })
  );
  for (const n of KROPKI_ORIENTACYJNE.filter((k) => k <= PROGI)) {
    korzen.append(
      svg("circle", {
        class: "kropka-orient",
        cx: (xProgu(n - 1) + xProgu(n)) / 2,
        cy: GORA + 3 * WIERSZ,
        r: 8,
      })
    );
  }
  for (let n = 1; n <= PROGI; n++) {
    korzen.append(svg("line", { class: "prog", x1: xProgu(n), x2: xProgu(n), y1: GORA, y2: GORA + wysokoscPol }));
  }
  korzen.append(svg("rect", { class: "siodelko", x: X_SIODELKA - 4, y: GORA - 2, width: 8, height: wysokoscPol + 4 }));
  for (let s = 1; s <= 6; s++) {
    const y = GORA + WIERSZ * (s - 0.5);
    const gruba = s >= 4;
    korzen.append(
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
      korzen.append(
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
    korzen.append(svg("text", { class: "numer-struny", x: -LEWA / 2, y: GORA + WIERSZ * (s - 0.5) + 6, "text-anchor": "middle" }, String(s)));
  }
  for (let p = 0; p <= PROGI; p++) {
    const [a, b] = granicePola(p);
    korzen.append(
      svg("text", { class: "numer-progu", x: (a + b) / 2, y: GORA + wysokoscPol + 23, "text-anchor": "middle" }, String(p))
    );
  }

  const warstwaNazw = svg("g", { class: "warstwa-nazw" });
  const warstwaKropek = svg("g", { class: "warstwa-kropek" });
  const warstwaPol = svg("g", { class: "warstwa-pol" });
  korzen.append(warstwaPol, warstwaNazw, warstwaKropek);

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
    // Gdy ramka się przewija, pointerdown mógłby być początkiem przewijania, więc odpowiada dopiero click.
    let obsluzonoPointer = false;
    korzen.addEventListener("pointerdown", (e) => {
      obsluzonoPointer = false;
      const pole = e.target.closest ? e.target.closest(".pole") : null;
      if (!pole) return;
      if (e.pointerType === "mouse" && e.button !== 0) return;
      const ramka = korzen.parentElement;
      if (ramka && ramka.scrollWidth > ramka.clientWidth) return;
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
      const kierunki = { ArrowRight: [0, 1], ArrowLeft: [0, -1], ArrowUp: [-1, 0], ArrowDown: [1, 0] };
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
      warstwaNazw.append(
        svg("circle", { class: "etykieta-tlo", cx: x, cy: y, r: 13 }),
        svg("text", { class: "etykieta-tekst", x, y: y + 5, "text-anchor": "middle" }, m.nazwa)
      );
    }
  }
  rysujNazwy();

  const kropki = new Map();
  function kropka(klucz, m, rodzaj, promien) {
    const stara = kropki.get(klucz);
    if (stara) stara.remove();
    kropki.delete(klucz);
    if (!m || m.prog > PROGI) return;
    const { x, y } = srodekPola(m.struna, m.prog);
    const nowa = svg("circle", {
      class: `kropka-odp kropka-${rodzaj || "neutralna"}`,
      cx: x,
      cy: y,
      r: promien,
      role: klikalny ? null : "img",
      "aria-label": klikalny ? null : opis(m),
      "aria-hidden": klikalny ? "true" : null,
    });
    warstwaKropek.append(nowa);
    kropki.set(klucz, nowa);
    przewinDoKropki(nowa);
  }

  // Gdy ramka się przewija, ustaw ją tak, żeby środek kropki był w środku ramki.
  function przewinDoKropki(kropkaEl) {
    if (typeof requestAnimationFrame !== "function") return;
    requestAnimationFrame(() => {
      const ramka = korzen.parentElement;
      if (!ramka || ramka.clientWidth === 0 || ramka.scrollWidth <= ramka.clientWidth) return;
      const r = ramka.getBoundingClientRect();
      const k = kropkaEl.getBoundingClientRect();
      const srodek = k.left + k.width / 2 - r.left + ramka.scrollLeft;
      const najdalej = ramka.scrollWidth - ramka.clientWidth;
      ramka.scrollLeft = Math.max(0, Math.min(najdalej, srodek - ramka.clientWidth / 2));
    });
  }

  kontener.append(korzen);

  return {
    element: korzen,
    pokazNazwy(wartosc) {
      pokazNazwy = Boolean(wartosc);
      rysujNazwy();
    },
    ustawKropke(m, rodzaj) {
      kropka("glowna", m, rodzaj, 14);
    },
    zaznacz(m, rodzaj) {
      kropka("druga", m, rodzaj, 11);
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
