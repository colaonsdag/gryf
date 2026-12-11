// Rozdział 2: Puste struny — nazwy E A d g h e¹, rymowanka, brzmienie, zapis na pięciolinii.

const PUSTE = [
  { struna: 6, midi: 40, nazwa: "E" },
  { struna: 5, midi: 45, nazwa: "A" },
  { struna: 4, midi: 50, nazwa: "d" },
  { struna: 3, midi: 55, nazwa: "g" },
  { struna: 2, midi: 59, nazwa: "h" },
  { struna: 1, midi: 64, nazwa: "e¹" },
];

export default {
  id: "r2",
  numer: 2,
  tytul: "Puste struny",
  opis: "Nazwy pustych strun, ich brzmienie i miejsce na pięciolinii.",
  lekcje: [
    {
      id: "r2-l1",
      tytul: "Nazwy pustych strun",
      opis: "E, A, d, g, h, e¹ i rymowanka.",
      kroki: [
        {
          typ: "wyjasnienie",
          tytul: "Od najgrubszej do najcieńszej",
          tekst: [
            "Puste struny od 6 do 1 to: E, A, d, g, h, e¹.",
            "Duża litera (E, A) znaczy, że dźwięk jest niski. Mała litera to dźwięk wyżej. e¹ z jedynką jest jeszcze wyżej.",
          ],
          ilustracja: { rodzaj: "gryf", kropki: PUSTE.map((p) => ({ struna: p.struna, prog: 0, litera: p.nazwa })) },
        },
        {
          typ: "wyjasnienie",
          tytul: "Rymowanka Gryfka",
          tekst: ["Ela, Ania, Dobrze Grają, Hej, Ela!", "Pierwsze litery to E, A, D, G, H, E: puste struny od 6 do 1."],
          ilustracja: { rodzaj: "maskotka", nastroj: "radosc" },
        },
        {
          typ: "pokaz",
          tytul: "Posłuchaj pustych strun",
          tekst: ["E, A, d, g, h, e¹."],
          animacja: { rodzaj: "gryf", kolejno: PUSTE.map((p) => ({ struna: p.struna, prog: 0 })) },
        },
        { typ: "sprobuj", pytanie: { typ: "nazwa", struna: 6, prog: 0, tekst: "Jak nazywa się pusta struna 6?" } },
        { typ: "sprobuj", pytanie: { typ: "nazwa", struna: 2, prog: 0, tekst: "Jak nazywa się pusta struna 2?" } },
        {
          typ: "test",
          pytania: [5, 4, 3, 1].map((s) => ({ typ: "nazwa", struna: s, prog: 0, tekst: `Jak nazywa się pusta struna ${s}?` })),
        },
      ],
    },
    {
      id: "r2-l2",
      tytul: "Wysoko i nisko",
      opis: "Jak brzmią puste struny.",
      kroki: [
        {
          typ: "wyjasnienie",
          tytul: "Dwie struny e",
          tekst: [
            "Struna 6 i struna 1 mają tę samą nazwę: e. Struna 1 brzmi o dwie oktawy wyżej.",
            "Oktawa to ten sam dźwięk, tylko wyżej albo niżej. Ucho słyszy, że to „to samo”, ale w innym miejscu.",
          ],
          ilustracja: { rodzaj: "gryf", kropki: [{ struna: 6, prog: 0, litera: "E" }, { struna: 1, prog: 0, litera: "e¹" }] },
        },
        {
          typ: "pokaz",
          tytul: "E i e¹",
          tekst: ["Posłuchaj: najpierw struna 6, potem struna 1."],
          animacja: { rodzaj: "gryf", kolejno: [{ struna: 6, prog: 0 }, { struna: 1, prog: 0 }] },
        },
        { typ: "sprobuj", pytanie: { typ: "wybor", tekst: "Która pusta struna brzmi najniżej?", opcje: ["struna 1 (e¹)", "struna 6 (E)"], dobra: 1 } },
        { typ: "sprobuj", pytanie: { typ: "dzwiek", midi: 64, tekst: "Posłuchaj. Jaki to dźwięk?" } },
        {
          typ: "test",
          pytania: [
            { typ: "dzwiek", midi: 55, tekst: "Posłuchaj. Która to pusta struna?" },
            { typ: "dzwiek", midi: 45, tekst: "Posłuchaj. Która to pusta struna?" },
            { typ: "wybor", tekst: "Oktawa to…", opcje: ["ten sam dźwięk wyżej albo niżej", "dwa sąsiednie progi", "najgrubsza struna"], dobra: 0 },
          ],
        },
      ],
    },
    {
      id: "r2-l3",
      tytul: "Puste struny na pięciolinii",
      opis: "Gdzie zapisuje się każdą pustą strunę.",
      kroki: [
        {
          typ: "wyjasnienie",
          tytul: "Sześć nut",
          tekst: [
            "Tak wyglądają puste struny w nutach, od E do e¹.",
            "Najniższe nuty mają pod spodem krótkie linie dodane. Więcej o nich w następnym rozdziale.",
          ],
          ilustracja: { rodzaj: "pieciolinia", nuty: PUSTE.map((p) => p.midi), nazwy: true },
        },
        {
          typ: "pokaz",
          tytul: "Nuta po nucie",
          tekst: ["Posłuchaj i patrz, jak nuta idzie w górę."],
          animacja: { rodzaj: "pieciolinia", kolejno: PUSTE.map((p) => p.midi) },
        },
        { typ: "sprobuj", pytanie: { typ: "nuta", midi: 64, tekst: "Jaka to nuta?" } },
        { typ: "sprobuj", pytanie: { typ: "nuta", midi: 55, tekst: "Jaka to nuta?" } },
        {
          typ: "test",
          pytania: [59, 50, 45, 40].map((midi) => ({ typ: "nuta", midi, tekst: "Jaka to nuta?" })),
        },
      ],
    },
  ],
  boss: {
    pula: [
      ...PUSTE.map((p) => ({ typ: "nazwa", struna: p.struna, prog: 0, tekst: `Jak nazywa się pusta struna ${p.struna}?` })),
      ...PUSTE.map((p) => ({ typ: "nuta", midi: p.midi, tekst: "Jaka to nuta?" })),
      { typ: "dzwiek", midi: 64, tekst: "Posłuchaj. Jaki to dźwięk?" },
      { typ: "dzwiek", midi: 59, tekst: "Posłuchaj. Jaki to dźwięk?" },
      { typ: "dzwiek", midi: 55, tekst: "Posłuchaj. Jaki to dźwięk?" },
    ],
  },
};
