// Wspólne elementy interfejsu: nagłówek ekranu, kafle, zakładki, pasek postępu, wybór trudności,
// okienka nagród, konfetti, „+N punktów”, okno dialogowe.

import { el, svg } from "./dom.js";
import { ikona } from "./ikony.js";
import { rysujGryfka } from "./maskotka.js";
import { TRUDNOSCI, POZIOMY } from "./trudnosc-rdzen.js";
import { ODZNAKI, RANGI } from "./postep-rdzen.js";
import { dzwiekUI } from "./dzwieki-ui.js";

export const ruchOgraniczony = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

export function naglowekEkranu({ tytul, podtytul = null, wstecz = null, akcje = null }) {
  return el(
    "header",
    { class: "naglowek-ekranu" },
    wstecz ? el("a", { href: wstecz, class: "przycisk-wstecz", "aria-label": "Wróć" }, ikona("wstecz")) : null,
    el("div", { class: "teksty" }, el("h1", {}, tytul), podtytul ? el("p", { class: "podtytul" }, podtytul) : null),
    akcje ? el("div", { class: "pasek-odstep" }) : null,
    akcje
  );
}

// Przełącznik zakładek w obrębie ekranu (zamiast przewijania długiej strony).
// opcje: [{ id, tekst, nazwaIkony? }]; zmien(id) wołane po wyborze innej zakładki.
export function przelacznik({ opcje, wartosc, zmien, etykieta, klasa = "" }) {
  const grupa = el("div", { class: `zakladki-ekranu ${klasa}`.trim(), role: "tablist", "aria-label": etykieta });
  for (const o of opcje) {
    const wybrana = o.id === wartosc;
    grupa.append(
      el(
        "button",
        {
          type: "button",
          role: "tab",
          class: "bez-wcisniecia",
          "data-zakladka-ekranu": o.id,
          "aria-selected": wybrana ? "true" : "false",
          tabindex: wybrana ? "0" : "-1",
          onclick: (e) => {
            if (e.currentTarget.getAttribute("aria-selected") !== "true") zmien(o.id);
          },
          onkeydown: (e) => {
            const i = opcje.indexOf(o);
            const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
            if (!d) return;
            e.preventDefault();
            zmien(opcje[(i + d + opcje.length) % opcje.length].id);
          },
        },
        o.nazwaIkony ? ikona(o.nazwaIkony) : null,
        el("span", {}, o.tekst)
      )
    );
  }
  return grupa;
}

// Zakładki z panelami w jednym ekranie: przełączanie bez przebudowy, tylko ukrywanie paneli.
// panele: { id: [węzły] }. naZmiane(id) po każdej zmianie (np. zapis adresu, ponowne dopasowanie).
export function zestawZakladek({ opcje, wartosc, panele, etykieta, naZmiane = () => {}, klasa = "" }) {
  let biezaca = opcje.some((o) => o.id === wartosc) ? wartosc : opcje[0].id;
  const elementyPaneli = new Map();
  const przelacz = przelacznik({ opcje, wartosc: biezaca, zmien: (id) => ustaw(id, true), etykieta, klasa });
  for (const o of opcje) {
    const panel = el("div", { class: "panel-zakladki", role: "tabpanel", "aria-label": o.tekst, "data-panel": o.id, hidden: o.id !== biezaca }, panele[o.id] || []);
    elementyPaneli.set(o.id, panel);
  }
  function ustaw(id, zFokusem) {
    biezaca = id;
    for (const b of przelacz.querySelectorAll("[role=tab]")) {
      const tak = b.dataset.zakladkaEkranu === id;
      b.setAttribute("aria-selected", tak ? "true" : "false");
      b.setAttribute("tabindex", tak ? "0" : "-1");
      if (tak && zFokusem) b.focus({ preventScroll: true });
    }
    for (const [pid, panel] of elementyPaneli) panel.hidden = pid !== id;
    naZmiane(id);
  }
  return { przelacznik: przelacz, panele: [...elementyPaneli.values()], ustaw, biezaca: () => biezaca };
}

// Duży przycisk-kafel na ekranach wyboru: ikona, tytuł i krótki dopisek w jednej linii.
export function przyciskKafel({ tytul, opis = null, nazwaIkony, href = null, onclick = null, odcien = null, znaczek = null, glowny = false, etykieta = null }) {
  const tresc = [
    el("span", { class: "kafel-ikona" }, ikona(nazwaIkony)),
    el("span", { class: "kafel-teksty" }, el("span", { class: "kafel-tytul" }, tytul), opis ? el("span", { class: "kafel-opis" }, opis) : null),
    znaczek ? el("span", { class: "kafel-znaczek" }, znaczek) : null,
  ];
  const atrybuty = { class: glowny ? "przycisk-kafel glowny-kafel" : "przycisk-kafel", "data-odcien": odcien, "aria-label": etykieta };
  return href ? el("a", { ...atrybuty, href }, tresc) : el("button", { ...atrybuty, type: "button", onclick }, tresc);
}

export function pasekPostepu(procent, etykieta) {
  const wypelnienie = el("span");
  wypelnienie.style.transform = `scaleX(${Math.max(0, Math.min(100, procent)) / 100})`;
  return el(
    "div",
    { class: "pasek-postepu", role: "progressbar", "aria-valuemin": 0, "aria-valuemax": 100, "aria-valuenow": Math.round(procent), "aria-label": etykieta },
    wypelnienie
  );
}

export function wyborTrudnosci(aktualna, onZmiana, etykieta = "Poziom trudności") {
  const grupa = el("div", { class: "wybor-trudnosci", role: "group", "aria-label": etykieta });
  const odswiez = (t) => {
    for (const b of grupa.querySelectorAll("button")) b.setAttribute("aria-pressed", b.dataset.trudnosc === t ? "true" : "false");
  };
  TRUDNOSCI.forEach((t, i) => {
    grupa.append(
      el(
        "button",
        {
          type: "button",
          class: "bez-wcisniecia",
          "data-trudnosc": t,
          "aria-pressed": "false",
          onclick: () => {
            odswiez(t);
            onZmiana(t);
          },
        },
        el("span", { class: "gwiazdki-trudnosci", "aria-hidden": "true" }, "★".repeat(i + 1)),
        el("span", {}, POZIOMY[t].nazwa)
      )
    );
  });
  odswiez(aktualna);
  return grupa;
}

// ——— Nagrody ———

let toasty = null;

function kontenerToastow() {
  if (!toasty || !toasty.isConnected) {
    toasty = el("div", { class: "toasty", role: "status", "aria-live": "polite" });
    document.body.append(toasty);
  }
  return toasty;
}

export function toast({ nazwaIkony = "gwiazda", tytul, opis = "" }) {
  const t = el("div", { class: "toast" }, el("span", { class: "medalion" }, ikona(nazwaIkony)), el("div", {}, el("strong", {}, tytul), opis ? el("span", {}, opis) : null));
  kontenerToastow().append(t);
  setTimeout(() => {
    t.classList.add("znika");
    setTimeout(() => t.remove(), 300);
  }, 3600);
}

export function opisNagrody(n) {
  if (n.rodzaj === "odznaka") {
    const o = ODZNAKI.find((x) => x.id === n.id);
    return o ? { nazwaIkony: o.ikona, tytul: `Nowa odznaka: ${o.nazwa}`, opis: o.opis } : null;
  }
  if (n.rodzaj === "ranga") return { nazwaIkony: "korona", tytul: `Awans: ${RANGI[n.indeks].nazwa}`, opis: "Zdobywasz nową rangę." };
  if (n.rodzaj === "cel") return { nazwaIkony: "tarcza", tytul: "Cel dnia zdobyty", opis: "Dzisiejszy plan wykonany. Brawo!" };
  if (n.rodzaj === "seria" && n.dlugosc > 1) return { nazwaIkony: "plomien", tytul: `Seria: ${n.dlugosc} dni z rzędu`, opis: "Ćwiczysz dzień po dniu." };
  return null;
}

// W trakcie rundy nagrody czekają, żeby nie zasłaniać pytania i licznika czasu.
let wstrzymane = false;
const czekajace = [];

export function wstrzymajNagrody(tak) {
  wstrzymane = Boolean(tak);
  if (wstrzymane) return;
  const doPokazania = czekajace.splice(0);
  doPokazania.forEach((n, i) => setTimeout(() => pokazNagrode(n), i * 450));
}

export function pokazNagrode(n) {
  const opis = opisNagrody(n);
  if (!opis) return;
  if (wstrzymane) {
    czekajace.push(n);
    return;
  }
  toast(opis);
  if (n.rodzaj === "odznaka" || n.rodzaj === "ranga" || n.rodzaj === "cel") {
    dzwiekUI("nagroda");
    konfetti();
  }
}

export function plusPunkty(punkty, zrodlo) {
  if (!punkty || !zrodlo || !zrodlo.getBoundingClientRect) return;
  const r = zrodlo.getBoundingClientRect();
  const p = el("div", { class: "plus-punkty", "aria-hidden": "true" }, `+${punkty}`);
  p.style.left = `${r.left + r.width / 2}px`;
  p.style.top = `${r.top - 6}px`;
  document.body.append(p);
  setTimeout(() => p.remove(), 950);
}

const KOLORY_KONFETTI = ["#f5b82e", "#e5383b", "#1d9cc8", "#5bb94b", "#9b48c6", "#f48c25"];

export function konfetti() {
  if (ruchOgraniczony()) return;
  const plotno = el("canvas", { class: "konfetti", "aria-hidden": "true" });
  const skala = Math.min(2, window.devicePixelRatio || 1);
  plotno.width = innerWidth * skala;
  plotno.height = innerHeight * skala;
  document.body.append(plotno);
  const c = plotno.getContext("2d");
  c.scale(skala, skala);
  const czastki = Array.from({ length: 120 }, (_, i) => ({
    x: innerWidth / 2 + (Math.random() - 0.5) * 80,
    y: innerHeight * 0.35,
    vx: (Math.random() - 0.5) * 12,
    vy: -Math.random() * 12 - 4,
    obrot: Math.random() * Math.PI,
    vo: (Math.random() - 0.5) * 0.3,
    w: 6 + Math.random() * 6,
    h: 4 + Math.random() * 4,
    kolor: KOLORY_KONFETTI[i % KOLORY_KONFETTI.length],
  }));
  const start = performance.now();
  function klatka(t) {
    const czas = t - start;
    c.clearRect(0, 0, innerWidth, innerHeight);
    for (const p of czastki) {
      p.vy += 0.35;
      p.vx *= 0.99;
      p.x += p.vx;
      p.y += p.vy;
      p.obrot += p.vo;
      c.save();
      c.globalAlpha = Math.max(0, 1 - czas / 2200);
      c.translate(p.x, p.y);
      c.rotate(p.obrot);
      c.fillStyle = p.kolor;
      c.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      c.restore();
    }
    if (czas < 2200) requestAnimationFrame(klatka);
    else plotno.remove();
  }
  requestAnimationFrame(klatka);
}

// Okno dialogowe z przyciskami. Zwraca Promise z wartością wybranego przycisku (albo null przy zamknięciu).
export function okno({ tytul, tresc = [], przyciski = [{ tekst: "OK", wartosc: true, glowny: true }], nastroj = null }) {
  return new Promise((rozwiaz) => {
    const d = el("dialog", { class: "okno", "aria-labelledby": "okno-tytul" });
    // iPhone przed iOS 15.4 nie zna okien <dialog>: wtedy okno udaje je samo (tło, środek ekranu, Escape).
    const natywne = typeof d.showModal === "function";
    let tlo = null;
    const naEscape = (e) => {
      if (e.key === "Escape" || e.key === "Esc") {
        e.preventDefault();
        zamknij(null);
      }
    };
    const zamknij = (w) => {
      if (natywne) d.close();
      else {
        document.removeEventListener("keydown", naEscape, true);
        if (tlo) tlo.remove();
      }
      d.remove();
      rozwiaz(w);
    };
    d.append(
      el(
        "div",
        { class: "zawartosc-okna" },
        nastroj ? rysujGryfka({ nastroj, rozmiar: 88 }) : null,
        el("h2", { id: "okno-tytul" }, tytul),
        tresc,
        el(
          "div",
          { class: "rzad" },
          przyciski.map((p) => el("button", { type: "button", class: p.glowny ? "glowny duzy" : p.klasa || "duzy", onclick: () => zamknij(p.wartosc) }, p.tekst))
        )
      )
    );
    d.addEventListener("cancel", (e) => {
      e.preventDefault();
      zamknij(null);
    });
    if (natywne) {
      document.body.append(d);
      d.showModal();
      return;
    }
    tlo = el("div", { class: "tlo-okna-zastepczego" });
    d.classList.add("okno-zastepcze");
    d.setAttribute("open", "");
    d.setAttribute("role", "dialog");
    d.setAttribute("aria-modal", "true");
    document.body.append(tlo, d);
    document.addEventListener("keydown", naEscape, true);
    const pierwszy = d.querySelector("input, button");
    if (pierwszy) pierwszy.focus();
  });
}

// Pierścień celu dnia w kształcie rozety otworu rezonansowego gitary.
export function rozeta(procent, liczba, podpis) {
  const r = 54;
  const obwod = 2 * Math.PI * r;
  const luk = svg("circle", { class: "postep-rozety", cx: 66, cy: 66, r, "stroke-dasharray": obwod, "stroke-dashoffset": obwod, transform: "rotate(-90 66 66)" });
  const korzen = svg(
    "svg",
    { viewBox: "0 0 132 132", class: "rozeta", role: "img", "aria-label": `Cel dnia: ${procent}%` },
    svg("circle", { class: "tlo-rozety", cx: 66, cy: 66, r }),
    svg("circle", { class: "ozdoba", cx: 66, cy: 66, r: 44 }),
    svg("circle", { class: "ozdoba", cx: 66, cy: 66, r: 40 }),
    luk,
    svg("circle", { class: "otwor", cx: 66, cy: 66, r: 36 }),
    svg("text", { class: "liczba-rozety", x: 66, y: 70, "text-anchor": "middle" }, String(liczba)),
    svg("text", { class: "podpis-rozety", x: 66, y: 86, "text-anchor": "middle" }, podpis)
  );
  requestAnimationFrame(() => requestAnimationFrame(() => luk.setAttribute("stroke-dashoffset", String(obwod * (1 - Math.min(100, procent) / 100)))));
  return korzen;
}
