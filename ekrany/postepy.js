// Ekran Postępy w zakładkach (jeden ekran, bez przewijania): wyniki (ranga, seria, tydzień, powtórki),
// mapy opanowania, odznaki, rekordy, profil (profile, ustawienia, kopia). Druk pokazuje wszystkie zakładki.

import { el, svg } from "../dom.js";
import * as postep from "../postep.js";
import { ikona } from "../ikony.js";
import { naglowekEkranu, pasekPostepu, okno, toast, zestawZakladek } from "../ui.js";
import { zbudujGryf, kolorMapy, czyPion } from "../gryf.js";
import { zaplanujDopasowanie } from "../dopasuj.js";
import { rysujPieciolinie } from "../pieciolinia.js";
import { QUIZY } from "../quizy.js";
import { TRUDNOSCI, POZIOMY } from "../trudnosc-rdzen.js";
import { ODZNAKI, opanowanie, ranga, seriaAktualna, doPowtorki, dodajDni } from "../postep-rdzen.js";
import { KOLORY_PROFILU, CELE_DNIA } from "../magazyn-rdzen.js";
import { slowoDni } from "./start.js";
import { punktow } from "../odmiana.js";
import { CWICZENIA_MIKROFONU } from "./graj.js";
import { idRekorduBlitz } from "./blitz.js";
import { idRekorduLotu } from "./lot.js";
import { idRekorduRytmu, TAKTY } from "./rytm.js";

const NAZWY_DNI = ["nd", "pn", "wt", "śr", "cz", "pt", "sb"];

// Zakładki ekranu: adres #postepy/<zakładka>.
export const ZAKLADKI_POSTEPOW = [
  { id: "wyniki", tekst: "Wyniki", nazwaIkony: "postepy" },
  { id: "mapy", tekst: "Mapy", nazwaIkony: "gryf" },
  { id: "odznaki", tekst: "Odznaki", nazwaIkony: "medal" },
  { id: "rekordy", tekst: "Rekordy", nazwaIkony: "korona" },
  { id: "profil", tekst: "Profil", nazwaIkony: "osoba" },
];
const NAZWY_KOLOROW = { morski: "morski", koralowy: "koralowy", sloneczny: "słoneczny", sliwkowy: "śliwkowy", lesny: "leśny", niebieski: "niebieski" };

function awatar(profil, rozmiar = null) {
  const a = el("span", { class: "awatar", "data-kolor": profil.kolor, "aria-hidden": "true" }, (profil.imie || "?").slice(0, 1).toUpperCase());
  if (rozmiar) {
    a.style.width = `${rozmiar}px`;
    a.style.height = `${rozmiar}px`;
  }
  return a;
}

function wykresTygodnia(profil, dzis) {
  const dni = Array.from({ length: 7 }, (_, i) => dodajDni(dzis, i - 6));
  const wartosci = dni.map((d) => (profil.dni[d] ? profil.dni[d].punkty : 0));
  const cel = profil.ustawienia.celDnia;
  const maks = Math.max(cel * 1.2, ...wartosci);
  const W = 350;
  const H = 150;
  const dol = 124;
  const wys = (v) => (v / maks) * (dol - 18);
  const korzen = svg("svg", { viewBox: `0 0 ${W} ${H}`, class: "wykres-tygodnia", role: "img", "aria-label": `Punkty z ostatnich 7 dni: ${wartosci.join(", ")}` });
  const yCelu = dol - wys(cel);
  korzen.append(svg("line", { class: "linia-celu", x1: 0, x2: W, y1: yCelu, y2: yCelu }));
  dni.forEach((d, i) => {
    const x = 10 + i * 48;
    const h = Math.max(4, wys(wartosci[i]));
    const klasa = d === dzis ? "slupek dzis" : wartosci[i] >= cel ? "slupek pelny" : "slupek";
    const [r, m, dd] = d.split("-").map(Number);
    korzen.append(
      svg("rect", { class: klasa, x, y: dol - h, width: 34, height: h, rx: 8 }),
      svg("text", { x: x + 17, y: H - 6, "text-anchor": "middle" }, NAZWY_DNI[new Date(r, m - 1, dd).getDay()]),
      wartosci[i] > 0 ? svg("text", { class: "wartosc", x: x + 17, y: dol - h - 5, "text-anchor": "middle" }, String(wartosci[i])) : null
    );
  });
  return korzen;
}

function legendaMapy() {
  return el(
    "p",
    { class: "mapa-legenda" },
    ...[
      [kolorMapy(0.1), "słabo"],
      [kolorMapy(0.4), "w drodze"],
      [kolorMapy(0.7), "dobrze"],
      [kolorMapy(0.95), "opanowane"],
    ].map(([kolor, opis]) => {
      const i = el("i", { "aria-hidden": "true" });
      i.style.background = kolor;
      return el("span", {}, i, opis);
    })
  );
}

function mapaNut(profil, dane) {
  const znane = new Map();
  for (const m of dane.miejsca) {
    if (m.pieciolinia.znak !== null) continue;
    const k = `nuta:${m.pieciolinia.pozycja}:-`;
    if (!znane.has(k)) znane.set(k, { ...m.pieciolinia, klasa: m.klasa });
  }
  const wszystkie = [...znane.entries()].sort((a, b) => a[1].pozycja - b[1].pozycja);
  const kolor = ([k]) => kolorMapy(profil.umiejetnosci[k] ? opanowanie(profil.umiejetnosci[k]) : null) || "#ffffff";
  const czesci = [];
  for (let i = 0; i < wszystkie.length; i += 6) czesci.push(wszystkie.slice(i, i + 6));
  return czesci.map((czesc) =>
    el("div", { class: "blok-pieciolinii" }, rysujPieciolinie({ nuty: czesc.map((w) => ({ ...w[1], kolor: kolor(w) })), bezNazwy: true }))
  );
}

// W aplikacji na Androida link „download” nic nie robi (WebView nie pobiera plików),
// więc zapis robi wtyczka aplikacji (android/.../GryfPliki.java). Zwraca true, gdy plik zapisano.
let zapisWToku = false;
async function pobierzPlik(nazwa, tekst) {
  const wtyczka = globalThis.Capacitor?.Plugins?.GryfPliki;
  if (wtyczka && typeof wtyczka.zapisz === "function") {
    if (zapisWToku) return false; // podwójne stuknięcie: jeden zapis naraz
    zapisWToku = true;
    try {
      await wtyczka.zapisz({ nazwa, tekst });
      return true;
    } catch {
      return false;
    } finally {
      zapisWToku = false;
    }
  }
  const url = URL.createObjectURL(new Blob([tekst], { type: "application/json" }));
  const a = el("a", { href: url, download: nazwa });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}

const nut = (w) => `${w} ${w === 1 ? "nuta" : w % 10 >= 2 && w % 10 <= 4 && (w % 100 < 12 || w % 100 > 14) ? "nuty" : "nut"}`;

// Gry i ćwiczenia z mikrofonem: skąd wziąć rekord i jak go opisać.
const GRY = [
  { tytul: "Blitz 60 s", ikona: "piorun", odcien: "gra", id: idRekorduBlitz, opis: nut },
  { tytul: "Nuty w locie", ikona: "nuta", odcien: "gra", id: idRekorduLotu, opis: nut },
  ...Object.entries(CWICZENIA_MIKROFONU).map(([rodzaj, c]) => ({ tytul: c.tytul, ikona: c.ikona, odcien: "graj", id: (t) => `${rodzaj}.${t}`, opis: (w) => `${w}/10` })),
  { tytul: "Rytm: gra na gitarze", ikona: "metronom", odcien: "graj", id: (t) => idRekorduRytmu("gitara", t), opis: (w) => `${w}/${TAKTY.gitara}` },
  { tytul: "Rytm: Stukaj w rytm", ikona: "metronom", odcien: "graj", id: (t) => idRekorduRytmu("stuk", t), opis: (w) => `${w}/${TAKTY.stuk * 4}` },
];

export function ekranPostepy(dane, odswiezWszystko) {
  const wybranePodzakladki = new Map();
  const element = el("section", { class: "ekran", id: "ekran-postepy", hidden: true });
  document.getElementById("tresc").append(element);

  async function oknoProfilu(profil = null) {
    let kolor = profil ? profil.kolor : KOLORY_PROFILU[postep.profile().length % KOLORY_PROFILU.length];
    const pole = el("input", { type: "text", id: "imie-profilu", maxlength: 30, autocomplete: "off", value: profil ? profil.imie : "" });
    const kolory = el(
      "div",
      { class: "kolory-profilu", role: "group", "aria-label": "Kolor" },
      KOLORY_PROFILU.map((k) =>
        el("button", {
          type: "button",
          class: "awatar bez-wcisniecia",
          "data-kolor": k,
          "aria-label": NAZWY_KOLOROW[k],
          "aria-pressed": k === kolor ? "true" : "false",
          onclick: (e) => {
            kolor = k;
            for (const b of kolory.children) b.setAttribute("aria-pressed", b === e.currentTarget ? "true" : "false");
          },
        })
      )
    );
    const wynik = await okno({
      tytul: profil ? "Zmień profil" : "Nowy profil",
      tresc: [el("label", { class: "pole-opis", for: "imie-profilu" }, "Imię"), pole, el("span", { class: "pole-opis" }, "Kolor"), kolory],
      przyciski: [
        { tekst: "Anuluj", wartosc: false },
        { tekst: profil ? "Zapisz" : "Dodaj profil", wartosc: true, glowny: true },
      ],
    });
    if (!wynik) return;
    const imie = pole.value.trim();
    if (profil) postep.zmienProfil({ imie, kolor });
    else postep.dodajProfil(imie, kolor);
    odswiezWszystko();
  }

  function segmenty(etykieta, opcje, wartosc, zmien) {
    return el(
      "div",
      { class: "segmenty", role: "group", "aria-label": etykieta },
      opcje.map(([w, tekst]) =>
        el("button", { type: "button", class: "bez-wcisniecia", "aria-pressed": w === wartosc ? "true" : "false", onclick: () => zmien(w) }, tekst)
      )
    );
  }

  function zbuduj(zakladka = "wyniki") {
    const p = postep.profil();
    const dzis = postep.dzis();
    const r = ranga(p.punkty);
    const seria = seriaAktualna(p, dzis);
    const tydzien = Array.from({ length: 7 }, (_, i) => p.dni[dodajDni(dzis, -i)]).filter(Boolean);
    const msTygodnia = tydzien.reduce((a, d) => a + d.ms, 0);
    const minuty = Math.round(msTygodnia / 60000);
    const odpowiedzi = Object.values(p.dni).reduce((a, d) => a + d.odpowiedzi, 0);
    const dobre = Object.values(p.dni).reduce((a, d) => a + d.dobre, 0);
    const zdobyte = ODZNAKI.filter((o) => p.odznaki[o.id]).length;

    const podsumowanie = el(
      "div",
      { class: "panel" },
      el("div", { class: "panel-naglowek" }, el("h2", {}, r.nazwa), el("span", { class: "chip chip-punkty liczby" }, ikona("gwiazda"), `${p.punkty} pkt`)),
      pasekPostepu(r.procent, "Postęp do następnej rangi"),
      el("p", { class: "cichy-tekst" }, r.nastepna ? `${punktow(r.doNastepnej)} do rangi ${r.nastepna.nazwa}.` : "Najwyższa ranga zdobyta."),
      el(
        "div",
        { class: "statystyki" },
        el("div", { class: "statystyka" }, el("strong", {}, String(seria)), el("span", {}, `${slowoDni(seria)} z rzędu (rekord: ${p.seria.najdluzsza})`)),
        el("div", { class: "statystyka" }, el("strong", {}, minuty === 0 && msTygodnia > 0 ? "<1 min" : `${minuty} min`), el("span", {}, "nauki w 7 dni")),
        el("div", { class: "statystyka" }, el("strong", {}, odpowiedzi ? `${Math.round((100 * dobre) / odpowiedzi)}%` : "–"), el("span", {}, `dobrych z ${odpowiedzi} odpowiedzi`))
      )
    );

    const tygodniowy = el("div", { class: "panel" }, el("div", { class: "panel-naglowek" }, el("h2", {}, "Ostatnie 7 dni"), el("span", { class: "cichy-tekst" }, `cel: ${p.ustawienia.celDnia} pkt`)), wykresTygodnia(p, dzis));

    const ramka = el("div", { class: "gryf-ramka mapa" });
    const gryf = zbudujGryf(ramka, dane, { etykieta: "Mapa opanowania gryfu", pion: czyPion() });
    gryf.pokazMape((m) => {
      const s = p.umiejetnosci[`miejsce:${m.struna}-${m.prog}`];
      return s ? opanowanie(s) : null;
    });
    const mapaGryfu = el("div", { class: "panel panel-wypelnij" }, el("div", { class: "panel-naglowek" }, el("h2", {}, "Mapa gryfu")), legendaMapy(), ramka);

    const sluch = el(
      "div",
      { class: "do-powtorki" },
      dane.klasy.map((k) => {
        const s = p.umiejetnosci[`sluch:${k.klasa}`];
        const i = el("i", { "aria-hidden": "true" });
        i.style.background = kolorMapy(s ? opanowanie(s) : null) || "var(--tlo-2)";
        return el("span", { class: "nuta-chip" }, i, k.przycisk);
      })
    );
    const mapaNutPanel = el(
      "div",
      { class: "panel" },
      el("div", { class: "panel-naglowek" }, el("h2", {}, "Nuty i słuch")),
      el("div", { class: "siatka-nut" }, mapaNut(p, dane)),
      el("p", { class: "cichy-tekst" }, "Rozpoznawanie ze słuchu:"),
      sluch
    );

    const zalegle = doPowtorki(p, dzis, 30);
    const powtorka = el(
      "div",
      { class: "panel" },
      el("div", { class: "panel-naglowek" }, el("h2", {}, "Do powtórki"), zalegle.length ? el("a", { href: "#cwicz/powtorka", class: "przycisk-a przycisk-glowny bez-druku" }, ikona("graj"), "Powtórz") : null),
      zalegle.length
        ? el("p", { class: "cichy-tekst" }, `${zalegle.length} na dziś. Najpierw najsłabsze.`)
        : el("p", { class: "cichy-tekst" }, "Nic nie czeka na powtórkę. Zagraj nowy quiz, żeby odkryć więcej.")
    );

    // Opis odznaki otwiera się po dotknięciu, żeby siatka zmieściła się na jednym ekranie.
    const odznaki = el(
      "div",
      { class: "panel panel-wypelnij" },
      el("div", { class: "panel-naglowek" }, el("h2", {}, "Odznaki"), el("span", { class: "cichy-tekst" }, `${zdobyte} z ${ODZNAKI.length}`)),
      el(
        "div",
        { class: "odznaki" },
        ODZNAKI.map((o) =>
          el(
            "button",
            {
              type: "button",
              class: p.odznaki[o.id] ? "odznaka zdobyta bez-wcisniecia" : "odznaka bez-wcisniecia",
              "aria-label": `${o.nazwa}${p.odznaki[o.id] ? ", zdobyta" : ", jeszcze nie"}. ${o.opis}`,
              onclick: () =>
                okno({
                  tytul: o.nazwa,
                  tresc: [el("p", {}, o.opis), el("p", { class: "cichy-tekst" }, p.odznaki[o.id] ? "Zdobyta!" : "Jeszcze przed Tobą.")],
                  przyciski: [{ tekst: "OK", wartosc: true, glowny: true }],
                }),
            },
            el("span", { class: "medalion", "aria-hidden": "true" }, ikona(p.odznaki[o.id] ? o.ikona : "klodka")),
            el("strong", { "aria-hidden": "true" }, o.nazwa)
          )
        )
      ),
      el("p", { class: "cichy-tekst podpowiedz-odznak" }, "Dotknij odznaki, żeby zobaczyć, za co jest.")
    );

    const rekordy = el(
      "div",
      { class: "panel" },
      el("div", { class: "panel-naglowek" }, el("h2", {}, "Rekordy quizów")),
      el(
        "div",
        { class: "lista-profili" },
        QUIZY.map((q) =>
          el(
            "div",
            { class: "profil-wiersz" },
            el("span", { class: "kafel-ikona", "data-odcien": q.odcien }, ikona(q.ikona)),
            el(
              "div",
              { class: "teksty" },
              el("strong", {}, q.tytul),
              el(
                "div",
                { class: "rekordy-poziomy" },
                TRUDNOSCI.map((t, i) => {
                  const w = p.rekordy[`${q.rodzaj}.${t}`];
                  return el("span", { class: w ? "rekord-poziomu jest" : "rekord-poziomu" }, el("small", { "aria-label": POZIOMY[t].nazwa }, "★".repeat(i + 1)), w ? `${w.wynik}/10` : "–");
                })
              )
            ),
            el("span")
          )
        )
      )
    );

    const rekordyGier = el(
      "div",
      { class: "panel" },
      el("div", { class: "panel-naglowek" }, el("h2", {}, "Rekordy gier")),
      el(
        "div",
        { class: "lista-profili" },
        GRY.map((g) =>
          el(
            "div",
            { class: "profil-wiersz" },
            el("span", { class: "kafel-ikona", "data-odcien": g.odcien }, ikona(g.ikona)),
            el(
              "div",
              { class: "teksty" },
              el("strong", {}, g.tytul),
              el(
                "div",
                { class: "rekordy-poziomy" },
                TRUDNOSCI.map((t, i) => {
                  const w = p.rekordy[g.id(t)];
                  return el("span", { class: w ? "rekord-poziomu jest" : "rekord-poziomu" }, el("small", { "aria-label": POZIOMY[t].nazwa }, "★".repeat(i + 1)), w ? g.opis(w.wynik) : "–");
                })
              )
            ),
            el("span")
          )
        )
      )
    );

    const profile = el(
      "div",
      { class: "panel bez-druku" },
      el("div", { class: "panel-naglowek" }, el("h2", {}, "Profile na tym urządzeniu"), el("button", { type: "button", onclick: () => oknoProfilu() }, ikona("plus"), "Dodaj")),
      el(
        "div",
        { class: "lista-profili" },
        postep.profile().map((x) => {
          const aktywny = x.id === p.id;
          return el(
            "div",
            { class: aktywny ? "profil-wiersz aktywny" : "profil-wiersz" },
            awatar(x, 44),
            el("div", { class: "teksty" }, el("strong", {}, x.imie || "Bez imienia"), el("span", {}, `${x.punkty} pkt, ${ranga(x.punkty).nazwa}${aktywny ? ", teraz grasz" : ""}`)),
            el(
              "div",
              { class: "rzad" },
              aktywny
                ? el("button", { type: "button", onclick: () => oknoProfilu(x) }, "Zmień")
                : el(
                    "button",
                    {
                      type: "button",
                      onclick: () => {
                        postep.przelaczProfil(x.id);
                        odswiezWszystko();
                      },
                    },
                    "Przełącz"
                  ),
              postep.profile().length > 1
                ? el(
                    "button",
                    {
                      type: "button",
                      class: "ikonowy cichy",
                      "aria-label": `Usuń profil ${x.imie || "bez imienia"}`,
                      onclick: async () => {
                        const tak = await okno({
                          tytul: `Usunąć profil ${x.imie || "bez imienia"}?`,
                          tresc: [el("p", {}, "Znikną wszystkie punkty, odznaki i postępy tego profilu. Tego nie da się cofnąć, chyba że masz kopię w pliku.")],
                          przyciski: [
                            { tekst: "Zostaw", wartosc: false, glowny: true },
                            { tekst: "Usuń profil", wartosc: true, klasa: "duzy ciemny" },
                          ],
                          nastroj: "mysli",
                        });
                        if (tak) {
                          postep.usunProfil(x.id);
                          odswiezWszystko();
                        }
                      },
                    },
                    ikona("kosz")
                  )
                : null
            )
          );
        })
      )
    );

    const u = p.ustawienia;
    const ustawienia = el(
      "div",
      { class: "panel bez-druku" },
      el("div", { class: "panel-naglowek" }, el("h2", {}, "Ustawienia")),
      el(
        "div",
        { class: "ustawienie" },
        el("div", { class: "teksty" }, el("strong", {}, "Wygląd"), el("span", {}, "„Scena” to ciemny motyw na wieczór.")),
        segmenty("Wygląd", [["auto", "Auto"], ["jasny", "Jasny"], ["scena", "Scena"]], u.motyw, (w) => {
          postep.ustawienie("motyw", w);
          odswiezWszystko();
        })
      ),
      el(
        "div",
        { class: "ustawienie" },
        el("div", { class: "teksty" }, el("strong", {}, "Cel dnia"), el("span", {}, "Ile punktów dziennie.")),
        segmenty("Cel dnia", CELE_DNIA.map((c) => [c, String(c)]), u.celDnia, (w) => {
          postep.ustawienie("celDnia", w);
          odswiezWszystko();
        })
      ),
      el(
        "div",
        { class: "ustawienie" },
        el("div", { class: "teksty" }, el("strong", {}, "Kolory dźwięków"), el("span", {}, "Każdy dźwięk ma swój kolor na łatwym i średnim poziomie.")),
        segmenty("Kolory dźwięków", [[true, "Tak"], [false, "Nie"]], u.kolory, (w) => {
          postep.ustawienie("kolory", w);
          odswiezWszystko();
        })
      ),
      el(
        "div",
        { class: "ustawienie" },
        el("div", { class: "teksty" }, el("strong", {}, "Dźwięki nagród"), el("span", {}, "Krótkie sygnały przy odpowiedziach.")),
        segmenty("Dźwięki nagród", [[true, "Tak"], [false, "Nie"]], u.dzwiekiUI, (w) => {
          postep.ustawienie("dzwiekiUI", w);
          odswiezWszystko();
        })
      )
    );

    const plik = el("input", { type: "file", accept: "application/json,.json", hidden: true });
    plik.addEventListener("change", async () => {
      const f = plik.files && plik.files[0];
      plik.value = "";
      if (!f) return;
      if (f.size > 1_000_000) {
        toast({ nazwaIkony: "krzyzyk", tytul: "Nie wczytano kopii", opis: "Ten plik jest za duży." });
        return;
      }
      const tak = await okno({
        tytul: "Wczytać kopię?",
        tresc: [el("p", {}, `Postępy z pliku zastąpią obecne postępy profilu ${p.imie || "bez imienia"}.`)],
        przyciski: [
          { tekst: "Anuluj", wartosc: false },
          { tekst: "Wczytaj", wartosc: true, glowny: true },
        ],
      });
      if (!tak) return;
      const w = postep.importuj(await f.text());
      if (w.ok) {
        toast({ nazwaIkony: "ptaszek", tytul: "Kopia wczytana", opis: "Postępy są z powrotem." });
        odswiezWszystko();
      } else toast({ nazwaIkony: "krzyzyk", tytul: "Nie wczytano kopii", opis: w.blad });
    });
    const kopia = el(
      "div",
      { class: "panel bez-druku" },
      el("div", { class: "panel-naglowek" }, el("h2", {}, "Kopia postępów")),
      postep.trwaly()
        ? el("p", { class: "cichy-tekst" }, "Postępy są zapisane tylko na tym urządzeniu. Przy zmianie telefonu zapisz kopię do pliku i wczytaj ją na nowym.")
        : el("p", { class: "ostrzezenie" }, "Ta przeglądarka nie pozwala zapisać postępów (np. w trybie prywatnym). Zapisz kopię do pliku przed zamknięciem strony."),
      el(
        "div",
        { class: "rzad" },
        el(
          "button",
          {
            type: "button",
            onclick: async () => {
              const zapisano = await pobierzPlik(`gryf-kopia-${(p.imie || "profil").toLowerCase().replace(/[^a-z0-9ąćęłńóśźż]+/g, "-")}-${dzis}.json`, postep.eksport());
              if (zapisano) toast({ nazwaIkony: "pobierz", tytul: "Kopia zapisana", opis: "Plik jest w pobranych." });
            },
          },
          ikona("pobierz"),
          "Zapisz kopię"
        ),
        el("button", { type: "button", onclick: () => plik.click() }, ikona("wczytaj"), "Wczytaj kopię"),
        plik
      )
    );

    const naZmiane = () => {
      history.replaceState(null, "", `#postepy/${glowne.biezaca()}`);
      zaplanujDopasowanie(true);
    };
    // Wybrana podzakładka zostaje po przebudowie ekranu (np. po zmianie ustawienia).
    const pod = (opcje, panele, etykieta) => {
      const z = zestawZakladek({
        opcje,
        wartosc: wybranePodzakladki.get(etykieta) || opcje[0].id,
        panele,
        etykieta,
        klasa: "male",
        naZmiane: (id) => {
          wybranePodzakladki.set(etykieta, id);
          zaplanujDopasowanie(true);
        },
      });
      return [z.przelacznik, ...z.panele];
    };
    const glowne = zestawZakladek({
      opcje: ZAKLADKI_POSTEPOW,
      wartosc: zakladka,
      etykieta: "Postępy",
      klasa: "zwarty",
      naZmiane,
      panele: {
        wyniki: [podsumowanie, tygodniowy, powtorka],
        mapy: pod(
          [
            { id: "gryf", tekst: "Gryf" },
            { id: "nuty", tekst: "Nuty i słuch" },
          ],
          { gryf: [mapaGryfu], nuty: [mapaNutPanel] },
          "Rodzaj mapy"
        ),
        odznaki: [odznaki],
        rekordy: pod(
          [
            { id: "quizy", tekst: "Quizy" },
            { id: "gry", tekst: "Gry i gitara" },
          ],
          { quizy: [rekordy], gry: [rekordyGier] },
          "Rodzaj rekordów"
        ),
        profil: pod(
          [
            { id: "profile", tekst: "Profile" },
            { id: "ustawienia", tekst: "Ustawienia" },
            { id: "kopia", tekst: "Kopia" },
          ],
          { profile: [profile], ustawienia: [ustawienia], kopia: [kopia] },
          "Profil i ustawienia"
        ),
      },
    });

    element.replaceChildren(
      naglowekEkranu({
        tytul: p.imie ? `Postępy: ${p.imie}` : "Postępy",
        akcje: el("button", { type: "button", class: "bez-druku ikonowy cichy", "aria-label": "Drukuj postępy", onclick: () => window.print() }, ikona("druk")),
      }),
      el("p", { class: "tylko-druk" }, `Wydruk z dnia ${dzis}`),
      glowne.przelacznik,
      ...glowne.panele
    );
  }

  return {
    id: "postepy",
    tytul: "Postępy",
    element,
    wejdz(parametry) {
      const zakladka = ZAKLADKI_POSTEPOW.some((z) => z.id === parametry[0]) ? parametry[0] : "wyniki";
      zbuduj(zakladka);
    },
    wyjdz() {},
  };
}
