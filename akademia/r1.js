// Rozdział 1: Gitara z bliska — struny, ich numery, siodełko, progi, znaczniki.

const struny = [1, 2, 3, 4, 5, 6];

export default {
  id: "r1",
  numer: 1,
  tytul: "Gitara z bliska",
  opis: "Struny i ich numery, siodełko, progi i kropki na gryfie.",
  lekcje: [
    {
      id: "r1-l1",
      tytul: "Sześć strun",
      opis: "Która struna ma jaki numer.",
      kroki: [
        {
          typ: "wyjasnienie",
          tytul: "Gitara ma sześć strun",
          tekst: [
            "Struny mają numery od 1 do 6.",
            "Struna 1 jest najcieńsza i brzmi najwyżej. Struna 6 jest najgrubsza i brzmi najniżej.",
            "Na rysunku gryfu w Gryfie struna 1 jest na górze, tak jak widać ją, gdy patrzysz na gitarę leżącą na kolanach.",
          ],
          ilustracja: { rodzaj: "gryf", kropki: [{ struna: 1, prog: 0, litera: "1" }, { struna: 6, prog: 0, litera: "6" }] },
        },
        {
          typ: "pokaz",
          tytul: "Posłuchaj strun po kolei",
          tekst: ["Od najcieńszej do najgrubszej. Słychać, jak dźwięk schodzi w dół."],
          animacja: { rodzaj: "gryf", kolejno: struny.map((s) => ({ struna: s, prog: 0 })) },
        },
        { typ: "sprobuj", pytanie: { typ: "struna", numer: 1, tekst: "Dotknij struny 1." } },
        { typ: "sprobuj", pytanie: { typ: "struna", numer: 6, tekst: "Dotknij struny 6." } },
        {
          typ: "test",
          pytania: [
            { typ: "struna", numer: 3, tekst: "Dotknij struny 3." },
            { typ: "struna", numer: 5, tekst: "Dotknij struny 5." },
            { typ: "wybor", tekst: "Która struna brzmi najwyżej?", opcje: ["struna 1", "struna 6"], dobra: 0 },
          ],
        },
      ],
    },
    {
      id: "r1-l2",
      tytul: "Siodełko i progi",
      opis: "Pusta struna i pierwsze progi.",
      kroki: [
        {
          typ: "wyjasnienie",
          tytul: "Siodełko to próg zero",
          tekst: [
            "Na początku gryfu jest jasna listwa: siodełko. Struna zagrana bez dociskania to pusta struna. Mówimy na nią: próg 0.",
            "Metalowe pręciki na gryfie to progi. Liczymy je od siodełka: 1, 2, 3 i dalej.",
          ],
          ilustracja: { rodzaj: "gryf", kropki: [{ struna: 3, prog: 0, litera: "0" }, { struna: 3, prog: 1, litera: "1" }, { struna: 3, prog: 2, litera: "2" }] },
        },
        {
          typ: "wyjasnienie",
          tytul: "Gdzie położyć palec",
          tekst: [
            "Palec kładziemy tuż przed progiem, nie na nim. Wtedy dźwięk jest czysty, a struna nie brzęczy.",
            "Każdy próg dalej to dźwięk odrobinę wyższy.",
          ],
          ilustracja: { rodzaj: "maskotka", nastroj: "mysli" },
        },
        {
          typ: "pokaz",
          tytul: "Struna 1, próg po progu",
          tekst: ["Posłuchaj: od pustej struny do V progu dźwięk idzie w górę."],
          animacja: { rodzaj: "gryf", kolejno: [0, 1, 2, 3, 4, 5].map((p) => ({ struna: 1, prog: p })) },
        },
        { typ: "sprobuj", pytanie: { typ: "prog", prog: 3, tekst: "Dotknij III progu na dowolnej strunie." } },
        { typ: "sprobuj", pytanie: { typ: "prog", prog: 1, struna: 2, tekst: "Dotknij I progu na strunie 2." } },
        {
          typ: "test",
          pytania: [
            { typ: "prog", prog: 0, struna: 4, tekst: "Pokaż pustą strunę 4." },
            { typ: "prog", prog: 2, struna: 6, tekst: "Dotknij II progu na strunie 6." },
            { typ: "wybor", tekst: "Gdzie kładziemy palec?", opcje: ["tuż przed progiem", "na samym progu", "na siodełku"], dobra: 0 },
          ],
        },
      ],
    },
    {
      id: "r1-l3",
      tytul: "Kropki na gryfie",
      opis: "Znaczniki pomagają liczyć progi.",
      kroki: [
        {
          typ: "wyjasnienie",
          tytul: "Znaczniki",
          tekst: [
            "Na gryfie są kropki: przy III, V, VII i IX progu. Przy XII progu są dwie kropki.",
            "Dzięki nim nie trzeba liczyć progów od siodełka za każdym razem.",
          ],
          ilustracja: { rodzaj: "gryf", kropki: [3, 5, 7, 9, 12].map((p) => ({ struna: 3, prog: p, litera: String(p) })) },
        },
        {
          typ: "pokaz",
          tytul: "Skok po kropkach",
          tekst: ["Struna 3: III, V, VII, IX i XII próg."],
          animacja: { rodzaj: "gryf", kolejno: [3, 5, 7, 9, 12].map((p) => ({ struna: 3, prog: p })) },
        },
        { typ: "sprobuj", pytanie: { typ: "prog", prog: 5, tekst: "Dotknij V progu: tam jest kropka." } },
        { typ: "sprobuj", pytanie: { typ: "wybor", tekst: "Przy którym progu są dwie kropki?", opcje: ["VII", "IX", "XII"], dobra: 2 } },
        {
          typ: "test",
          pytania: [
            { typ: "prog", prog: 7, tekst: "Dotknij VII progu." },
            { typ: "prog", prog: 12, struna: 1, tekst: "Dotknij XII progu na strunie 1." },
            { typ: "prog", prog: 9, struna: 5, tekst: "Dotknij IX progu na strunie 5." },
          ],
        },
      ],
    },
  ],
  boss: {
    pula: [
      ...struny.map((s) => ({ typ: "struna", numer: s, tekst: `Dotknij struny ${s}.` })),
      { typ: "prog", prog: 0, struna: 2, tekst: "Pokaż pustą strunę 2." },
      { typ: "prog", prog: 1, struna: 1, tekst: "Dotknij I progu na strunie 1." },
      { typ: "prog", prog: 3, struna: 6, tekst: "Dotknij III progu na strunie 6." },
      { typ: "prog", prog: 5, struna: 4, tekst: "Dotknij V progu na strunie 4." },
      { typ: "prog", prog: 7, struna: 3, tekst: "Dotknij VII progu na strunie 3." },
      { typ: "prog", prog: 12, struna: 5, tekst: "Dotknij XII progu na strunie 5." },
      { typ: "wybor", tekst: "Która struna jest najgrubsza?", opcje: ["struna 1", "struna 6"], dobra: 1 },
      { typ: "wybor", tekst: "Jak nazywa się jasna listwa na początku gryfu?", opcje: ["siodełko", "próg", "kropka"], dobra: 0 },
      { typ: "wybor", tekst: "Pusta struna to próg…", opcje: ["0", "1", "12"], dobra: 0 },
    ],
  },
};
