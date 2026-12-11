// Szybkie pytanie do gier (Blitz, Pojedynek): nuta na pięciolinii albo kropka na gryfie i przyciski nazw.
// Układ jest stały (pięciolinia, gryf, przyciski), żeby przy szybkiej grze nic nie skakało.

import { el } from "../dom.js";
import * as postep from "../postep.js";
import { rysujPieciolinie } from "../pieciolinia.js";
import { zbudujGryf } from "../gryf.js";
import { POZIOMY } from "../trudnosc-rdzen.js";
import { losujRunde, nutaPytania, nazwaDzwieku, przyciskiKlas, sprawdz } from "../quiz-rdzen.js";

export const kolorySesji = (trudnosc) => (postep.profil().ustawienia.kolory ? POZIOMY[trudnosc].kolory : "brak");

// Nieskończony strumień pytań „nutka” i „nazwa” na zmianę losowo, z wagami powtórek.
export function strumienPytan(trudnosc, dane, rng = Math.random) {
  let zapas = [];
  return () => {
    if (zapas.length === 0) {
      const a = losujRunde("nutka", trudnosc, dane, rng, postep.wagaDla);
      const b = losujRunde("nazwa", trudnosc, dane, rng, postep.wagaDla);
      zapas = a.map((p, i) => (rng() < 0.5 ? p : b[i]));
    }
    return zapas.shift();
  };
}

// opcje: {trudnosc, kolory, naOdpowiedz(klasa, dobrze, przycisk)}. Zwraca {element, pokaz(p), zablokuj(), pokazWynik(p, klasa)}.
export function zbudujPlansze(dane, opcje) {
  const { trudnosc, kolory } = opcje;
  const blokPieciolinii = el("div", { class: "blok-pieciolinii" });
  const blokGryfu = el("div", { class: "gryf-ramka" });
  const zwarty = trudnosc !== "trudny" && typeof matchMedia === "function" && matchMedia("(max-width: 600px)").matches;
  const gryf = zbudujGryf(blokGryfu, dane, { etykieta: "Gryf gitary", zwarty, progiZwarte: POZIOMY[trudnosc].maxProg <= 4 ? 4 : 5, kolory });
  const odpowiedzi = el("div", { class: "odpowiedzi", role: "group", "aria-label": "Odpowiedzi" });
  const przyciski = new Map();
  let biezace = null;
  for (const { klasa, przycisk } of przyciskiKlas("nazwa", trudnosc, dane)) {
    const b = el(
      "button",
      { type: "button", class: `odpowiedz k${klasa}`, onclick: (e) => biezace && opcje.naOdpowiedz(klasa, sprawdz(biezace, klasa), e.currentTarget) },
      kolory !== "brak" ? el("i", { class: "kolor-dzwieku", "aria-hidden": "true" }) : null,
      przycisk
    );
    przyciski.set(klasa, b);
    odpowiedzi.append(b);
  }
  odpowiedzi.classList.toggle("duzo", przyciski.size > 7);
  const element = el("div", { class: "plansza-gry" }, el("div", { class: "scena" }, blokPieciolinii, blokGryfu), odpowiedzi);
  const miejsce = (p) => dane.miejsca.find((m) => m.struna === p.struna && m.prog === p.prog);

  return {
    element,
    pokaz(p) {
      biezace = p;
      const nuta = { ...nutaPytania(p, dane), klasa: p.klasa };
      blokPieciolinii.replaceChildren(rysujPieciolinie({ nuty: p.rodzaj === "nutka" ? [nuta] : [], bezNazwy: true, kolory: "brak" }));
      blokPieciolinii.dataset.aktywny = p.rodzaj === "nutka" ? "tak" : "nie";
      blokGryfu.dataset.aktywny = p.rodzaj === "nazwa" ? "tak" : "nie";
      gryf.wyczysc();
      if (p.rodzaj === "nazwa") gryf.ustawKropke(miejsce(p), "neutralna");
      for (const b of przyciski.values()) {
        b.disabled = false;
        b.classList.remove("poprawna", "bledna");
      }
    },
    zablokuj() {
      biezace = null;
      for (const b of przyciski.values()) b.disabled = true;
    },
    // Po odpowiedzi: zaznacz dobrą (i złą) i podpisz nutę.
    pokazWynik(p, klasa) {
      for (const [k, b] of przyciski) {
        b.disabled = true;
        if (k === p.klasa) b.classList.add("poprawna");
        else if (k === klasa) b.classList.add("bledna");
      }
      const nazwa = nazwaDzwieku(p, dane);
      if (p.rodzaj === "nazwa") gryf.ustawKropke(miejsce(p), "dobrze", nazwa.length <= 3 ? nazwa : null);
      else blokPieciolinii.replaceChildren(rysujPieciolinie({ nuty: [{ ...nutaPytania(p, dane), klasa: p.klasa }], nazwa, kolory }));
      return nazwa;
    },
  };
}
