// Rozdział 6: Oktawy — kształt oktawy, przejście przez strunę h, polowanie na wszystkie a i e.

const nazwa = (struna, prog) => ({ typ: "nazwa", struna, prog, tekst: `Jak nazywa się dźwięk: struna ${struna}, próg ${prog}?` });
const NAZWY = { 0: "c", 2: "d", 4: "e", 5: "f", 7: "g", 9: "a", 11: "h" };
const znajdz = (klasa, struna) => ({ typ: "znajdz", klasa, struna, maxProg: 12, tekst: `Znajdź ${NAZWY[klasa]} na strunie ${struna}.` });

const WSZYSTKIE_A = [[6, 5], [5, 0], [5, 12], [4, 7], [3, 2], [2, 10], [1, 5]];
const WSZYSTKIE_E = [[6, 0], [5, 7], [4, 2], [3, 9], [2, 5], [1, 0], [1, 12]];
const miejsca = (lista) => lista.map(([struna, prog]) => ({ struna, prog }));

export default {
  id: "r6",
  numer: 6,
  tytul: "Oktawy",
  opis: "Jeden kształt, który pokazuje tę samą nutę w innym miejscu gryfu.",
  znaki: true,
  lekcje: [
    {
      id: "r6-l1",
      tytul: "Kształt oktawy",
      opis: "Dwie struny cieńsze i dwa progi dalej.",
      kroki: [
        {
          typ: "wyjasnienie",
          tytul: "Ta sama nuta, oktawę wyżej",
          tekst: [
            "Oktawa to ta sama nazwa nuty, tylko wyżej albo niżej. Na gryfie ma stały kształt.",
            "Z dźwięku na strunie 6 albo 5 przeskocz o dwie struny cieńsze i o dwa progi dalej od siodełka. Tam jest ta sama nuta, oktawę wyżej.",
          ],
          ilustracja: { rodzaj: "gryf", kropki: [{ struna: 6, prog: 5, litera: "A" }, { struna: 4, prog: 7, litera: "a" }] },
        },
        {
          typ: "pokaz",
          tytul: "Dwie pary",
          tekst: ["A na strunie 6 i a na strunie 4. Potem G na strunie 6 i g na strunie 4."],
          animacja: { rodzaj: "gryf", kolejno: [{ struna: 6, prog: 5 }, { struna: 4, prog: 7 }, { struna: 6, prog: 3 }, { struna: 4, prog: 5 }] },
        },
        { typ: "sprobuj", pytanie: { typ: "wybor", tekst: "Jak dojść od nuty na strunie 5 do jej oktawy?", opcje: ["dwie struny cieńsze, dwa progi dalej", "jedna struna cieńsza, ten sam próg", "ta sama struna, jeden próg dalej"], dobra: 0 } },
        { typ: "sprobuj", pytanie: { ...znajdz(0, 3), tekst: "Na strunie 5 na III progu jest c. Znajdź jego oktawę na strunie 3." } },
        { typ: "test", pytania: [znajdz(7, 4), nazwa(4, 7), { ...znajdz(2, 3), tekst: "Na strunie 5 na V progu jest d. Znajdź jego oktawę na strunie 3." }] },
      ],
    },
    {
      id: "r6-l2",
      tytul: "Przez strunę h",
      opis: "Gdy kształt przechodzi przez strunę 2, dodaj jeden próg.",
      kroki: [
        {
          typ: "wyjasnienie",
          tytul: "Struna h jest inna",
          tekst: [
            "Między strunami 3 i 2 odstęp jest o półton mniejszy niż między innymi sąsiednimi strunami. Gdy oktawa przeskakuje przez strunę 2, kształt wydłuża się o jeden próg.",
            "Ze struny 4 na strunę 2 i ze struny 3 na strunę 1: dwie struny cieńsze i trzy progi dalej.",
          ],
          ilustracja: { rodzaj: "gryf", kropki: [{ struna: 4, prog: 2, litera: "e" }, { struna: 2, prog: 5, litera: "e" }] },
        },
        {
          typ: "pokaz",
          tytul: "Trzy progi dalej",
          tekst: ["e ze struny 4 na strunę 2, potem a ze struny 3 na strunę 1."],
          animacja: { rodzaj: "gryf", kolejno: [{ struna: 4, prog: 2 }, { struna: 2, prog: 5 }, { struna: 3, prog: 2 }, { struna: 1, prog: 5 }] },
        },
        { typ: "sprobuj", pytanie: { typ: "wybor", tekst: "O ile progów dalej leży oktawa, gdy przeskakujesz przez strunę 2?", opcje: ["o dwa", "o trzy", "o pięć"], dobra: 1 } },
        { typ: "sprobuj", pytanie: { ...znajdz(4, 2), tekst: "Na strunie 4 na II progu jest e. Znajdź jego oktawę na strunie 2." } },
        { typ: "test", pytania: [znajdz(9, 1), znajdz(7, 2), znajdz(7, 1), nazwa(2, 8)] },
      ],
    },
    {
      id: "r6-l3",
      tytul: "Polowanie na a",
      opis: "Wszystkie a do XII progu.",
      kroki: [
        {
          typ: "wyjasnienie",
          tytul: "Siedem a",
          tekst: [
            "Do XII progu a pojawia się siedem razy. Kotwice i oktawy prowadzą od jednego do drugiego.",
            "Pusta struna 5, jej XII próg, V próg struny 6, VII próg struny 4, II próg struny 3, X próg struny 2 i V próg struny 1.",
          ],
          ilustracja: { rodzaj: "gryf", kropki: WSZYSTKIE_A.map(([struna, prog]) => ({ struna, prog, litera: "a" })) },
        },
        {
          typ: "pokaz",
          tytul: "Od najniższego do najwyższego",
          tekst: ["Posłuchaj, jak to samo a wędruje w górę."],
          animacja: { rodzaj: "gryf", kolejno: miejsca([[5, 0], [6, 5], [4, 7], [3, 2], [5, 12], [2, 10], [1, 5]]) },
        },
        { typ: "sprobuj", pytanie: znajdz(9, 6) },
        { typ: "sprobuj", pytanie: znajdz(9, 2) },
        { typ: "test", pytania: [znajdz(9, 4), znajdz(9, 3), znajdz(9, 1), nazwa(2, 10)] },
      ],
    },
    {
      id: "r6-l4",
      tytul: "Polowanie na e",
      opis: "Wszystkie e do XII progu.",
      kroki: [
        {
          typ: "wyjasnienie",
          tytul: "Najczęstsza nuta gitary",
          tekst: [
            "Dwie puste struny to e, więc e łatwo znaleźć wszędzie.",
            "Puste struny 6 i 1, ich XII progi, VII próg struny 5, II próg struny 4, IX próg struny 3 i V próg struny 2.",
          ],
          ilustracja: { rodzaj: "gryf", kropki: WSZYSTKIE_E.map(([struna, prog]) => ({ struna, prog, litera: "e" })) },
        },
        {
          typ: "pokaz",
          tytul: "Wszystkie e",
          tekst: ["Od pustej struny 6 do XII progu struny 1."],
          animacja: { rodzaj: "gryf", kolejno: miejsca(WSZYSTKIE_E) },
        },
        { typ: "sprobuj", pytanie: znajdz(4, 5) },
        { typ: "sprobuj", pytanie: znajdz(4, 3) },
        { typ: "test", pytania: [znajdz(4, 4), znajdz(4, 2), nazwa(3, 9), { typ: "dzwiek", midi: 64, tekst: "Posłuchaj. Jaki to dźwięk?" }] },
      ],
    },
  ],
  boss: {
    pula: [
      znajdz(9, 6), znajdz(9, 4), znajdz(9, 3), znajdz(9, 2), znajdz(9, 1),
      znajdz(4, 5), znajdz(4, 3), znajdz(4, 2),
      znajdz(7, 4), znajdz(7, 2), znajdz(0, 3), znajdz(2, 3),
      nazwa(4, 7), nazwa(2, 8), nazwa(3, 9), nazwa(2, 10),
      { typ: "wybor", tekst: "Ile progów dalej leży oktawa ze struny 6 na strunie 4?", opcje: ["dwa", "trzy", "pięć"], dobra: 0 },
      { typ: "wybor", tekst: "Ile progów dalej leży oktawa ze struny 3 na strunie 1?", opcje: ["dwa", "trzy", "pięć"], dobra: 1 },
    ],
  },
};
