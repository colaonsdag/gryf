// Rozdział 4: Krzyżyki i bemole — półton, krzyżyk, bemol, kasownik, enharmonia.

const nuta = (midi) => ({ typ: "nuta", midi, tekst: "Jaka to nuta?" });
const nutaB = (midi) => ({ typ: "nuta", midi, zapis: "bemol", tekst: "Jaka to nuta?" });
const nazwa = (struna, prog) => ({ typ: "nazwa", struna, prog, tekst: `Jak nazywa się dźwięk: struna ${struna}, próg ${prog}?` });

// Dźwięki ze znakiem w I pozycji (progi 1–4).
const ZE_ZNAKIEM = [
  [1, 2], [2, 2], [2, 4], [3, 1], [3, 3], [4, 1], [4, 4], [5, 1], [5, 4], [6, 2], [6, 4],
];

export default {
  id: "r4",
  numer: 4,
  tytul: "Krzyżyki i bemole",
  opis: "Półton, krzyżyk, bemol, kasownik i dźwięki o dwóch nazwach.",
  znaki: true,
  lekcje: [
    {
      id: "r4-l1",
      tytul: "Półton",
      opis: "Jeden próg wyżej to jeden półton wyżej.",
      kroki: [
        {
          typ: "wyjasnienie",
          tytul: "Jeden próg, jeden półton",
          tekst: [
            "Półton to najmniejszy krok między dźwiękami w naszej muzyce.",
            "Na gitarze to bardzo proste: przesuwasz palec o jeden próg i dźwięk idzie o półton w górę albo w dół.",
          ],
          ilustracja: { rodzaj: "gryf", kropki: [{ struna: 1, prog: 0, litera: "e" }, { struna: 1, prog: 1, litera: "f" }] },
        },
        {
          typ: "wyjasnienie",
          tytul: "Gdzie nie ma nic pomiędzy",
          tekst: [
            "Między e i f oraz między h i c jest tylko półton. Te pary leżą na sąsiednich progach.",
            "Między innymi sąsiadami, na przykład f i g, są dwa półtony, czyli cały ton. Pomiędzy nimi zostaje jeden próg wolny.",
          ],
          ilustracja: { rodzaj: "gryf", kropki: [{ struna: 2, prog: 0, litera: "h" }, { struna: 2, prog: 1, litera: "c" }, { struna: 1, prog: 1, litera: "f" }, { struna: 1, prog: 3, litera: "g" }] },
        },
        {
          typ: "pokaz",
          tytul: "Po półtonie w górę",
          tekst: ["Struna 1, progi od 0 do 5. Każdy krok to półton."],
          animacja: { rodzaj: "gryf", kolejno: [0, 1, 2, 3, 4, 5].map((prog) => ({ struna: 1, prog })) },
        },
        { typ: "sprobuj", pytanie: { typ: "wybor", tekst: "O ile zmienia się dźwięk, gdy przesuwasz palec o jeden próg?", opcje: ["o półton", "o cały ton", "o oktawę"], dobra: 0 } },
        { typ: "sprobuj", pytanie: nazwa(2, 1) },
        {
          typ: "test",
          pytania: [
            nazwa(1, 1),
            { typ: "wybor", tekst: "Ile półtonów ma cały ton?", opcje: ["jeden", "dwa", "trzy"], dobra: 1 },
            { typ: "wybor", tekst: "Która para leży na sąsiednich progach?", opcje: ["e i f", "f i g", "c i d"], dobra: 0 },
          ],
        },
      ],
    },
    {
      id: "r4-l2",
      tytul: "Krzyżyk",
      opis: "Podwyższa o półton i dodaje końcówkę -is.",
      kroki: [
        {
          typ: "wyjasnienie",
          tytul: "Krzyżyk podwyższa",
          tekst: [
            "Krzyżyk przed nutą podwyższa ją o półton. Na gitarze: jeden próg dalej od siodełka.",
            "Do nazwy dodajemy -is: c staje się cis, d staje się dis, f staje się fis, g staje się gis, a a staje się ais.",
          ],
          ilustracja: { rodzaj: "pieciolinia", nuty: [65, 66], nazwy: true },
        },
        {
          typ: "pokaz",
          tytul: "Z f na fis",
          tekst: ["Struna 1: f na I progu, fis na II progu."],
          animacja: { rodzaj: "gryf", kolejno: [{ struna: 1, prog: 1 }, { struna: 1, prog: 2 }] },
        },
        { typ: "sprobuj", pytanie: nazwa(1, 2) },
        { typ: "sprobuj", pytanie: nuta(61) },
        {
          typ: "test",
          pytania: [nazwa(3, 1), nazwa(5, 4), nuta(56), nuta(54)],
        },
      ],
    },
    {
      id: "r4-l3",
      tytul: "Bemol i kasownik",
      opis: "Obniża o półton i dodaje końcówkę -es.",
      kroki: [
        {
          typ: "wyjasnienie",
          tytul: "Bemol obniża",
          tekst: [
            "Bemol przed nutą obniża ją o półton. Na gitarze: jeden próg bliżej siodełka.",
            "Do nazwy dodajemy -es: d staje się des, g staje się ges.",
          ],
          ilustracja: { rodzaj: "pieciolinia", nuty: [{ midi: 61, zapis: "bemol" }, { midi: 66, zapis: "bemol" }], nazwy: true },
        },
        {
          typ: "wyjasnienie",
          tytul: "Trzy wyjątki",
          tekst: [
            "Gdy nazwa zaczyna się od samogłoski, dodajemy samo -s: e staje się es, a a staje się as.",
            "Największy wyjątek: h z bemolem to po prostu b.",
          ],
          ilustracja: { rodzaj: "pieciolinia", nuty: [{ midi: 63, zapis: "bemol" }, { midi: 56, zapis: "bemol" }, { midi: 58, zapis: "bemol" }], nazwy: true },
        },
        {
          typ: "wyjasnienie",
          tytul: "Kasownik",
          tekst: [
            "Znak działa do końca taktu. Kasownik odwołuje krzyżyk albo bemol i nuta wraca do swojej zwykłej wysokości.",
          ],
          ilustracja: { rodzaj: "maskotka", nastroj: "mysli" },
        },
        { typ: "sprobuj", pytanie: { typ: "wybor", tekst: "Jak nazywa się h z bemolem?", opcje: ["b", "hes", "his"], dobra: 0 } },
        { typ: "sprobuj", pytanie: nutaB(63) },
        {
          typ: "test",
          pytania: [
            nutaB(56),
            nutaB(58),
            { typ: "wybor", tekst: "Co robi kasownik?", opcje: ["odwołuje krzyżyk lub bemol", "obniża o półton", "podwyższa o półton"], dobra: 0 },
            { typ: "wybor", tekst: "Jak nazywa się a z bemolem?", opcje: ["aes", "as", "ais"], dobra: 1 },
          ],
        },
      ],
    },
    {
      id: "r4-l4",
      tytul: "Jeden dźwięk, dwie nazwy",
      opis: "Cis to to samo co des.",
      kroki: [
        {
          typ: "wyjasnienie",
          tytul: "Enharmonia",
          tekst: [
            "Cis i des to ten sam próg i ten sam dźwięk. Różni się tylko zapis. To się nazywa enharmonia.",
            "Tak samo: dis i es, fis i ges, gis i as, ais i b.",
          ],
          ilustracja: { rodzaj: "pieciolinia", nuty: [61, { midi: 61, zapis: "bemol" }], nazwy: true },
        },
        {
          typ: "pokaz",
          tytul: "Znaki w I pozycji",
          tekst: ["Wszystkie dźwięki ze znakiem na progach od 1 do 4."],
          animacja: { rodzaj: "gryf", kolejno: ZE_ZNAKIEM.map(([struna, prog]) => ({ struna, prog })) },
        },
        { typ: "sprobuj", pytanie: { typ: "wybor", tekst: "Który dźwięk brzmi tak samo jak fis?", opcje: ["ges", "f", "g"], dobra: 0 } },
        { typ: "sprobuj", pytanie: nutaB(61) },
        {
          typ: "test",
          pytania: [nazwa(4, 1), nutaB(54), nuta(58), nazwa(6, 4), { typ: "dzwiek", midi: 66, tekst: "Posłuchaj. Jaki to dźwięk?" }],
        },
      ],
    },
  ],
  boss: {
    pula: [
      ...ZE_ZNAKIEM.map(([s, p]) => nazwa(s, p)),
      nuta(66), nuta(61), nuta(56), nutaB(63), nutaB(58), nutaB(56),
      { typ: "wybor", tekst: "Krzyżyk…", opcje: ["podwyższa o półton", "obniża o półton", "odwołuje znak"], dobra: 0 },
      { typ: "wybor", tekst: "Jak nazywa się e z bemolem?", opcje: ["ees", "es", "eis"], dobra: 1 },
      { typ: "wybor", tekst: "Między którymi dźwiękami jest tylko półton?", opcje: ["h i c", "c i d", "g i a"], dobra: 0 },
    ],
  },
};
