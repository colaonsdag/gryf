// Rozdział 7: I pozycja i gama C-dur — od nuty na pięciolinii do palca na gryfie i pierwszej melodii.

const nuta = (midi) => ({ typ: "nuta", midi, tekst: "Jaka to nuta?" });
const nazwa = (struna, prog) => ({ typ: "nazwa", struna, prog, tekst: `Jak nazywa się dźwięk: struna ${struna}, próg ${prog}?` });
const NAZWY = { 0: "c", 2: "d", 4: "e", 5: "f", 7: "g", 9: "a", 11: "h" };
// Gama C-dur w I pozycji: [struna, próg, midi, klasa].
const GAMA = [[5, 3, 48, 0], [4, 0, 50, 2], [4, 2, 52, 4], [4, 3, 53, 5], [3, 0, 55, 7], [3, 2, 57, 9], [2, 0, 59, 11], [2, 1, 60, 0]];
const zNuty = ([struna, prog, midi, klasa]) => ({
  typ: "znajdz",
  klasa,
  struna,
  maxProg: Math.max(3, prog),
  tekst: `Znajdź tę nutę na strunie ${struna}.`,
  ilustracja: { rodzaj: "pieciolinia", nuty: [midi] },
});

export default {
  id: "r7",
  numer: 7,
  tytul: "I pozycja i gama C-dur",
  opis: "Osiem dźwięków gamy: na gryfie, na pięciolinii i w pierwszej melodii.",
  lekcje: [
    {
      id: "r7-l1",
      tytul: "Gama C-dur na gryfie",
      opis: "Osiem dźwięków w I pozycji.",
      kroki: [
        {
          typ: "wyjasnienie",
          tytul: "I pozycja",
          tekst: [
            "W I pozycji lewa ręka zostaje przy siodełku: palec 1 gra na I progu, palec 2 na II, palec 3 na III.",
            "Gama C-dur to c, d, e, f, g, a, h, c. Nie ma w niej krzyżyków ani bemoli.",
          ],
          ilustracja: { rodzaj: "gryf", kropki: GAMA.map(([struna, prog, , klasa]) => ({ struna, prog, litera: NAZWY[klasa] })) },
        },
        {
          typ: "pokaz",
          tytul: "Gama w górę",
          tekst: ["Od c na strunie 5 do c na strunie 2."],
          animacja: { rodzaj: "gryf", kolejno: GAMA.map(([struna, prog]) => ({ struna, prog })) },
        },
        { typ: "sprobuj", pytanie: nazwa(4, 3) },
        { typ: "sprobuj", pytanie: { typ: "znajdz", klasa: 0, struna: 5, maxProg: 3, tekst: "Znajdź pierwsze c gamy na strunie 5." } },
        { typ: "test", pytania: [nazwa(3, 2), nazwa(4, 2), nazwa(2, 1), { typ: "znajdz", klasa: 9, struna: 3, maxProg: 3, tekst: "Znajdź a na strunie 3." }] },
      ],
    },
    {
      id: "r7-l2",
      tytul: "Gama C-dur na pięciolinii",
      opis: "Od c pod pięciolinią do c w trzecim polu.",
      kroki: [
        {
          typ: "wyjasnienie",
          tytul: "Schodki",
          tekst: [
            "Gama zaczyna się od c na pierwszej linii dodanej pod pięciolinią. Każda kolejna nuta jest o jeden stopień wyżej.",
            "Kończy się na c w trzecim polu.",
          ],
          ilustracja: { rodzaj: "pieciolinia", nuty: GAMA.map(([, , midi]) => midi), nazwy: true },
        },
        {
          typ: "pokaz",
          tytul: "Posłuchaj gamy",
          tekst: ["Patrz na nuty i słuchaj, jak idą w górę."],
          animacja: { rodzaj: "pieciolinia", kolejno: GAMA.map(([, , midi]) => midi) },
        },
        { typ: "sprobuj", pytanie: nuta(48) },
        { typ: "sprobuj", pytanie: nuta(53) },
        { typ: "test", pytania: [nuta(50), nuta(57), nuta(59), nuta(60), { typ: "dzwiek", midi: 55, tekst: "Posłuchaj. Jaki to dźwięk?" }] },
      ],
    },
    {
      id: "r7-l3",
      tytul: "Od nuty do palca",
      opis: "Czytasz nutę i od razu wiesz, gdzie ją zagrać.",
      kroki: [
        {
          typ: "wyjasnienie",
          tytul: "Trzy kroki",
          tekst: [
            "Najpierw nazwij nutę. Potem wybierz strunę. Na końcu policz próg.",
            "Przykład: nuta w pierwszym polu to f. W I pozycji f leży na strunie 4, na III progu.",
          ],
          ilustracja: { rodzaj: "pieciolinia", nuty: [53], nazwy: true },
        },
        {
          typ: "wyjasnienie",
          tytul: "Która struna?",
          tekst: [
            "c, d, e i f grasz na strunach 5 i 4. g i a na strunie 3. h i wysokie c na strunie 2.",
          ],
          ilustracja: { rodzaj: "gryf", kropki: GAMA.map(([struna, prog]) => ({ struna, prog })) },
        },
        { typ: "sprobuj", pytanie: zNuty(GAMA[2]) },
        { typ: "sprobuj", pytanie: zNuty(GAMA[5]) },
        { typ: "test", pytania: [zNuty(GAMA[0]), zNuty(GAMA[3]), zNuty(GAMA[6]), zNuty(GAMA[7])] },
      ],
    },
    {
      id: "r7-l4",
      tytul: "Pierwsza melodia",
      opis: "Wlazł kotek na płotek z nut.",
      kroki: [
        {
          typ: "wyjasnienie",
          tytul: "Pięć dźwięków wystarczy",
          tekst: [
            "Piosenka „Wlazł kotek na płotek” używa tylko c, d, e, f i g. Wszystkie znasz już z gamy.",
            "Zaczyna się od g na pustej strunie 3, potem dwa razy e na strunie 4.",
          ],
          ilustracja: { rodzaj: "pieciolinia", nuty: [55, 52, 52, 53, 50, 50, 48], nazwy: true },
        },
        {
          typ: "pokaz",
          tytul: "Posłuchaj początku",
          tekst: ["Wlazł kotek na płotek i mruga."],
          animacja: { rodzaj: "pieciolinia", kolejno: [55, 52, 52, 53, 50, 50, 48, 52, 55] },
        },
        { typ: "sprobuj", pytanie: nuta(55) },
        { typ: "sprobuj", pytanie: zNuty(GAMA[1]) },
        { typ: "test", pytania: [nuta(52), nuta(50), zNuty(GAMA[4]), { typ: "dzwiek", midi: 48, tekst: "Posłuchaj. Jaki to dźwięk?" }] },
        {
          typ: "wyjasnienie",
          tytul: "Teraz zagraj ją naprawdę",
          tekst: ["W ćwiczeniu Ścieżka Gryf słucha gitary i prowadzi przez melodię nuta po nucie."],
          ilustracja: { rodzaj: "maskotka", nastroj: "radosc" },
          odnosnik: { adres: "#cwicz/sciezka/kotek", tekst: "Zagraj „Wlazł kotek”" },
        },
      ],
    },
  ],
  boss: {
    pula: [
      ...GAMA.map(([, , midi]) => nuta(midi)),
      ...GAMA.map(([struna, prog]) => nazwa(struna, prog)),
      ...GAMA.map(zNuty),
    ],
  },
};
