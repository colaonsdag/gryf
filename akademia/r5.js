// Rozdział 5: Kotwice na gryfie — XII, V i VII próg oraz liczenie od kotwicy.

const nazwa = (struna, prog) => ({ typ: "nazwa", struna, prog, tekst: `Jak nazywa się dźwięk: struna ${struna}, próg ${prog}?` });
const NAZWY = { 0: "c", 2: "d", 4: "e", 5: "f", 7: "g", 9: "a", 11: "h" };
const znajdz = (klasa, struna) => ({ typ: "znajdz", klasa, struna, maxProg: 12, tekst: `Znajdź ${NAZWY[klasa]} na strunie ${struna}.` });

const PIATY = [[6, 5], [5, 5], [4, 5], [3, 4], [2, 5]];
const SIODMY = [[6, 7], [5, 7], [4, 7], [3, 7], [1, 7]];

export default {
  id: "r5",
  numer: 5,
  tytul: "Kotwice na gryfie",
  opis: "Progi V, VII i XII jako punkty, od których liczysz resztę.",
  znaki: true,
  lekcje: [
    {
      id: "r5-l1",
      tytul: "Dwunasty próg",
      opis: "Te same nazwy co puste struny.",
      kroki: [
        {
          typ: "wyjasnienie",
          tytul: "Podwójna kropka",
          tekst: [
            "Na XII progu są dwie kropki. To połowa struny.",
            "Dźwięk na XII progu ma tę samą nazwę co pusta struna, tylko brzmi oktawę wyżej. Znasz już więc wszystkie nazwy na XII progu: E, A, d, g, h, e.",
          ],
          ilustracja: { rodzaj: "gryf", kropki: [6, 5, 4, 3, 2, 1].map((struna, i) => ({ struna, prog: 12, litera: ["E", "A", "d", "g", "h", "e"][i] })) },
        },
        {
          typ: "pokaz",
          tytul: "Pusta i XII",
          tekst: ["Posłuchaj pary na strunie 4: pusta struna i XII próg."],
          animacja: { rodzaj: "gryf", kolejno: [{ struna: 4, prog: 0 }, { struna: 4, prog: 12 }] },
        },
        { typ: "sprobuj", pytanie: { typ: "wybor", tekst: "Co słychać na XII progu?", opcje: ["tę samą nutę co pusta struna, oktawę wyżej", "zupełnie inną nutę", "ten sam dźwięk co próg I"], dobra: 0 } },
        { typ: "sprobuj", pytanie: nazwa(3, 12) },
        { typ: "test", pytania: [nazwa(6, 12), nazwa(2, 12), nazwa(5, 12), { typ: "prog", prog: 12, struna: 1, tekst: "Dotknij XII progu na strunie 1." }] },
      ],
    },
    {
      id: "r5-l2",
      tytul: "Piąty próg",
      opis: "Na V progu jest następna pusta struna.",
      kroki: [
        {
          typ: "wyjasnienie",
          tytul: "Tak stroi się gitarę",
          tekst: [
            "Na V progu każdej struny jest ten sam dźwięk, co na następnej, cieńszej strunie pustej.",
            "Struna 6 na V progu to A, czyli pusta struna 5. Struna 5 na V progu to d, czyli pusta struna 4.",
          ],
          ilustracja: { rodzaj: "gryf", kropki: [{ struna: 6, prog: 5, litera: "A" }, { struna: 5, prog: 0, litera: "A" }] },
        },
        {
          typ: "wyjasnienie",
          tytul: "Jeden wyjątek: struna 3",
          tekst: ["Na strunie 3 trzeba zejść o jeden próg niżej. Pustą strunę h znajdziesz na jej IV progu."],
          ilustracja: { rodzaj: "gryf", kropki: [{ struna: 3, prog: 4, litera: "h" }, { struna: 2, prog: 0, litera: "h" }] },
        },
        {
          typ: "pokaz",
          tytul: "Schody strojenia",
          tekst: ["Od struny 6 do 2: dźwięk z V progu (na strunie 3 z IV), a po nim ta sama nuta na pustej strunie."],
          animacja: { rodzaj: "gryf", kolejno: PIATY.flatMap(([struna, prog]) => [{ struna, prog }, { struna: struna - 1, prog: 0 }]) },
        },
        { typ: "sprobuj", pytanie: nazwa(6, 5) },
        { typ: "sprobuj", pytanie: nazwa(3, 4) },
        { typ: "test", pytania: [nazwa(5, 5), nazwa(4, 5), nazwa(2, 5), znajdz(7, 4)] },
      ],
    },
    {
      id: "r5-l3",
      tytul: "Siódmy próg",
      opis: "Druga kotwica: VII próg.",
      kroki: [
        {
          typ: "wyjasnienie",
          tytul: "Kropka na VII progu",
          tekst: [
            "VII próg to kolejna kotwica. Struna 6 ma tu h, struna 5 ma e, struna 4 ma a, a struna 3 ma d.",
            "Zapamiętaj zwłaszcza dwie pary. Struna 5 ma na VII progu e, czyli tę samą nazwę co puste struny 6 i 1. Struny 6 i 1 mają na VII progu h, czyli tę samą nazwę co pusta struna 2.",
          ],
          ilustracja: { rodzaj: "gryf", kropki: SIODMY.slice(0, 4).map(([struna, prog], i) => ({ struna, prog, litera: ["h", "e", "a", "d"][i] })) },
        },
        {
          typ: "pokaz",
          tytul: "Kotwice na strunie 6",
          tekst: ["Pusta E, V próg A, VII próg H, XII próg e."],
          animacja: { rodzaj: "gryf", kolejno: [0, 5, 7, 12].map((prog) => ({ struna: 6, prog })) },
        },
        { typ: "sprobuj", pytanie: nazwa(5, 7) },
        { typ: "sprobuj", pytanie: nazwa(6, 7) },
        { typ: "test", pytania: [nazwa(4, 7), nazwa(3, 7), nazwa(1, 7), znajdz(11, 6)] },
      ],
    },
    {
      id: "r5-l4",
      tytul: "Liczenie od kotwicy",
      opis: "Od najbliższej kotwicy w górę albo w dół.",
      kroki: [
        {
          typ: "wyjasnienie",
          tytul: "Krok po kroku",
          tekst: [
            "Szukasz c na strunie 6? Startuj od kotwicy h na VII progu. Między h i c jest tylko półton, więc c jest na VIII progu.",
            "Szukasz d na strunie 5? Startuj od V progu, bo tam już jest d.",
          ],
          ilustracja: { rodzaj: "gryf", kropki: [{ struna: 6, prog: 7, litera: "h" }, { struna: 6, prog: 8, litera: "c" }] },
        },
        {
          typ: "pokaz",
          tytul: "Od A do d na strunie 6",
          tekst: ["A na V progu, h na VII, c na VIII i d na X."],
          animacja: { rodzaj: "gryf", kolejno: [5, 7, 8, 10].map((prog) => ({ struna: 6, prog })) },
        },
        { typ: "sprobuj", pytanie: znajdz(0, 6) },
        { typ: "sprobuj", pytanie: znajdz(7, 5) },
        { typ: "test", pytania: [znajdz(2, 6), znajdz(5, 4), znajdz(0, 3), znajdz(9, 2), nazwa(6, 8)] },
      ],
    },
  ],
  boss: {
    pula: [
      ...PIATY.map(([s, p]) => nazwa(s, p)),
      ...SIODMY.map(([s, p]) => nazwa(s, p)),
      nazwa(6, 12), nazwa(3, 12), nazwa(6, 8), nazwa(5, 3),
      znajdz(0, 6), znajdz(2, 6), znajdz(7, 5), znajdz(5, 4), znajdz(9, 2),
      { typ: "wybor", tekst: "Na którym progu struny 3 jest h?", opcje: ["IV", "V", "VII"], dobra: 0 },
    ],
  },
};
