// Poznaj gryf: dotykasz miejsca, słyszysz dźwięk i widzisz jego nazwę, strunę, próg i nutę.

import { el } from "./dom.js";
import * as audio from "./audio.js";
import { rysujPieciolinie } from "./pieciolinia.js";
import { zbudujGryf } from "./gryf.js";
import { naglowekEkranu } from "./ui.js";

export function zbudujPoznaj(panel, dane) {
  if (!dane) {
    panel.replaceChildren(el("p", { class: "blad" }, "Nie udało się wczytać danych. Odśwież stronę."));
    return;
  }
  const info = el("div", { class: "panel info-miejsca", "aria-live": "polite" }, el("p", { class: "cichy-tekst" }, "Dotknij dowolnego miejsca na gryfie, żeby usłyszeć dźwięk."));
  const ramka = el("div", { class: "gryf-ramka" });
  const gryf = zbudujGryf(ramka, dane, {
    opis: (m) => `struna ${m.struna}, próg ${m.prog}, ${m.przycisk}`,
    onWybor: pokaz,
    kolory: "pelne",
  });

  const przelacznik = el("input", { type: "checkbox", id: "pokaz-nazwy" });
  przelacznik.addEventListener("change", () => gryf.pokazNazwy(przelacznik.checked));

  function pokaz(m) {
    gryf.ustawKropke(m, "neutralna", m.nazwa_b ? null : m.nazwa);
    gryf.blysk(m);
    audio.ucisz();
    audio.zagrajDzwiek(m.midi, dane.a4);
    const nuty = [{ ...m.pieciolinia, klasa: m.klasa }];
    if (m.pieciolinia_b) nuty.push({ ...m.pieciolinia_b, klasa: m.klasa });
    info.replaceChildren(
      el(
        "div",
        { class: "teksty" },
        el("p", { class: `nazwa-duza k${m.klasa}` }, el("i", { "aria-hidden": "true" }), m.przycisk),
        el("p", { class: "cichy-tekst" }, m.prog === 0 ? `Struna ${m.struna}, pusta` : `Struna ${m.struna}, próg ${m.prog}`)
      ),
      el("div", { class: "blok-pieciolinii" }, rysujPieciolinie({ nuty, nazwa: m.przycisk, kolory: "pelne" }))
    );
  }

  panel.replaceChildren(
    naglowekEkranu({ tytul: "Poznaj gryf", podtytul: "Każde miejsce ma swój dźwięk i swoją nutę.", wstecz: "#cwicz" }),
    el("div", { class: "rzad" }, el("label", { class: "przelacznik", for: "pokaz-nazwy" }, przelacznik, "Pokaż nazwy dźwięków na gryfie")),
    ramka,
    info
  );
}
