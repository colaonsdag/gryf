// Poznaj gryf: klikasz miejsce, słyszysz dźwięk i widzisz jego nazwę, strunę, próg i nutę.

import { el } from "./dom.js";
import * as audio from "./audio.js";
import { rysujPieciolinie } from "./pieciolinia.js";
import { zbudujGryf } from "./gryf.js";

export function zbudujPoznaj(panel, dane) {
  if (!dane) {
    panel.replaceChildren(el("p", { class: "blad" }, "Nie udało się wczytać danych. Odśwież stronę."));
    return;
  }
  const info = el("div", { class: "karta info-miejsca", "aria-live": "polite" }, el("p", {}, "Wybierz miejsce na gryfie, żeby usłyszeć dźwięk."));
  const ramka = el("div", { class: "gryf-ramka" });
  const gryf = zbudujGryf(ramka, dane, {
    opis: (m) => `struna ${m.struna}, próg ${m.prog}, ${m.przycisk}`,
    onWybor: pokaz,
  });

  const przelacznik = el("input", { type: "checkbox", id: "pokaz-nazwy" });
  przelacznik.addEventListener("change", () => gryf.pokazNazwy(przelacznik.checked));

  function pokaz(m) {
    gryf.ustawKropke(m, "neutralna");
    audio.ucisz();
    audio.zagrajDzwiek(m.midi, dane.a4);
    const nuty = [m.pieciolinia];
    if (m.pieciolinia_b) nuty.push(m.pieciolinia_b);
    info.replaceChildren(
      el(
        "div",
        { class: "info-tekst" },
        el("p", { class: "nazwa-duza" }, m.przycisk),
        el("p", {}, m.prog === 0 ? `Struna ${m.struna}, pusta` : `Struna ${m.struna}, próg ${m.prog}`)
      ),
      rysujPieciolinie({ nuty, nazwa: m.przycisk })
    );
  }

  panel.replaceChildren(
    el("div", { class: "quiz-pasek" }, el("h2", {}, "Poznaj gryf"), el("label", { class: "przelacznik", for: "pokaz-nazwy" }, przelacznik, " Pokaż nazwy")),
    ramka,
    info
  );
}
