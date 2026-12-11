// Rozdział 3: Pięciolinia — linie i pola, klucz wiolinowy, zapis gitary oktawę wyżej, linie dodane.

const NA_LINIACH = [52, 55, 59, 62, 65]; // e g h d f (zapis od dolnej linii)
const W_POLACH = [53, 57, 60, 64]; // f a c e
const POD_PIECIOLINIA = [50, 48, 47, 45, 43, 41, 40]; // d c h A G F E
const I_POZYCJA = [40, 41, 43, 45, 47, 48, 50, 52, 53, 55, 57, 59, 60, 62, 64, 65];

const nuta = (midi) => ({ typ: "nuta", midi, tekst: "Jaka to nuta?" });

export default {
  id: "r3",
  numer: 3,
  tytul: "Pięciolinia",
  opis: "Linie i pola, klucz wiolinowy i linie dodane pod pięciolinią.",
  lekcje: [
    {
      id: "r3-l1",
      tytul: "Linie i pola",
      opis: "Pięć linii, cztery pola i klucz wiolinowy.",
      kroki: [
        {
          typ: "wyjasnienie",
          tytul: "Pięć linii",
          tekst: [
            "Pięciolinia ma pięć linii. Liczymy je od dołu. Między liniami są cztery pola.",
            "Nuta może leżeć na linii (linia przechodzi przez jej środek) albo w polu (między liniami).",
          ],
          ilustracja: { rodzaj: "pieciolinia", nuty: [52, 53, 55], nazwy: true },
        },
        {
          typ: "wyjasnienie",
          tytul: "Klucz wiolinowy",
          tekst: [
            "Zakręcony znak na początku to klucz wiolinowy. Jego ślimak owija drugą linię od dołu.",
            "Na tej linii leży nuta g. Od niej łatwo policzyć inne nuty.",
          ],
          ilustracja: { rodzaj: "pieciolinia", nuty: [55], nazwy: true },
        },
        {
          typ: "pokaz",
          tytul: "Schodki w górę",
          tekst: ["Linia, pole, linia, pole: każda kolejna nuta jest o jeden stopień wyżej."],
          animacja: { rodzaj: "pieciolinia", kolejno: [52, 53, 55, 57, 59, 60, 62, 64, 65] },
        },
        { typ: "sprobuj", pytanie: { typ: "wybor", tekst: "Ile linii ma pięciolinia?", opcje: ["4", "5", "6"], dobra: 1 } },
        { typ: "sprobuj", pytanie: nuta(55) },
        { typ: "test", pytania: [nuta(53), nuta(57), nuta(52)] },
      ],
    },
    {
      id: "r3-l2",
      tytul: "Nuty na liniach i w polach",
      opis: "e g h d f oraz f a c e.",
      kroki: [
        {
          typ: "wyjasnienie",
          tytul: "Na liniach: e, g, h, d, f",
          tekst: ["Od dolnej linii: e, g, h, d, f.", "Rymowanka: Ela Gra Hymn Dla Franka."],
          ilustracja: { rodzaj: "pieciolinia", nuty: NA_LINIACH, nazwy: true },
        },
        {
          typ: "wyjasnienie",
          tytul: "W polach: f, a, c, e",
          tekst: ["Od dolnego pola: f, a, c, e.", "Razem to angielskie słowo FACE, czyli twarz."],
          ilustracja: { rodzaj: "pieciolinia", nuty: W_POLACH, nazwy: true },
        },
        {
          typ: "pokaz",
          tytul: "Same linie",
          tekst: ["Posłuchaj nut leżących na liniach."],
          animacja: { rodzaj: "pieciolinia", kolejno: NA_LINIACH },
        },
        { typ: "sprobuj", pytanie: nuta(59) },
        { typ: "sprobuj", pytanie: nuta(60) },
        { typ: "test", pytania: [nuta(62), nuta(65), nuta(57), nuta(64)] },
      ],
    },
    {
      id: "r3-l3",
      tytul: "Gitara brzmi oktawę niżej",
      opis: "Dlaczego nuty gitarowe zapisuje się wyżej.",
      kroki: [
        {
          typ: "wyjasnienie",
          tytul: "Zapis o oktawę wyżej",
          tekst: [
            "Gitara brzmi nisko. Gdyby zapisać jej dźwięki tak, jak brzmią, prawie wszystkie nuty wisiałyby pod pięciolinią.",
            "Dlatego nuty na gitarę zapisuje się o oktawę wyżej, niż brzmią. Czasem pod kluczem stoi mała ósemka, która o tym przypomina.",
          ],
          ilustracja: { rodzaj: "maskotka", nastroj: "mysli" },
        },
        {
          typ: "wyjasnienie",
          tytul: "Co to zmienia przy graniu",
          tekst: [
            "Nic: czytasz nutę i grasz ją w miejscu, które pokazuje Gryf. Ta zasada jest już wliczona w każde ćwiczenie.",
            "Warto ją znać, gdy grasz razem z fortepianem albo skrzypcami: ta sama nuta na papierze zabrzmi u nich wyżej.",
          ],
          ilustracja: { rodzaj: "pieciolinia", nuty: [64], nazwy: true },
        },
        { typ: "sprobuj", pytanie: { typ: "wybor", tekst: "Nuty na gitarę zapisuje się…", opcje: ["o oktawę wyżej, niż brzmią", "tak, jak brzmią", "o oktawę niżej, niż brzmią"], dobra: 0 } },
        { typ: "sprobuj", pytanie: { typ: "wybor", tekst: "Po co tak się robi?", opcje: ["żeby nuty nie wisiały daleko pod pięciolinią", "żeby gitara brzmiała głośniej", "żeby było trudniej"], dobra: 0 } },
      ],
    },
    {
      id: "r3-l4",
      tytul: "Linie dodane",
      opis: "Nuty pod pięciolinią: d, c, h, A, G, F, E.",
      kroki: [
        {
          typ: "wyjasnienie",
          tytul: "Krótkie linie pod spodem",
          tekst: [
            "Pod pięciolinią rysuje się krótkie linie dodane. Liczy się je tak samo: linia, pole, linia.",
            "Na pierwszej linii dodanej leży c. Na drugiej A. Na trzeciej F, a pod nią wisi E, czyli pusta struna 6.",
          ],
          ilustracja: { rodzaj: "pieciolinia", nuty: [48, 45, 41, 40], nazwy: true },
        },
        {
          typ: "pokaz",
          tytul: "Schodki w dół",
          tekst: ["Od d pod pięciolinią aż do najniższego E."],
          animacja: { rodzaj: "pieciolinia", kolejno: POD_PIECIOLINIA },
        },
        { typ: "sprobuj", pytanie: nuta(48) },
        { typ: "sprobuj", pytanie: nuta(45) },
        { typ: "test", pytania: [nuta(40), nuta(43), nuta(47), nuta(41), nuta(50)] },
      ],
    },
  ],
  boss: {
    pula: [
      ...I_POZYCJA.map(nuta),
      { typ: "wybor", tekst: "Którą linię owija klucz wiolinowy?", opcje: ["pierwszą", "drugą", "trzecią"], dobra: 1 },
      { typ: "wybor", tekst: "Nuty na gitarę zapisuje się…", opcje: ["o oktawę wyżej, niż brzmią", "tak, jak brzmią"], dobra: 0 },
    ],
  },
};
