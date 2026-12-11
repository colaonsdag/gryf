// Melodie do „Ścieżki”: ludowe i z domeny publicznej. Nuty jako MIDI brzmienia gitary
// (zapis na pięciolinii jest oktawę wyżej, co uwzględniają dane w dzwieki.json).

export const MELODIE = [
  {
    id: "gama-c",
    tytul: "Gama C-dur",
    opis: "Od c do c, w I pozycji.",
    poziom: "latwy",
    nuty: [48, 50, 52, 53, 55, 57, 59, 60],
  },
  {
    id: "kotek",
    tytul: "Wlazł kotek na płotek",
    opis: "Polska piosenka ludowa.",
    poziom: "latwy",
    nuty: [55, 52, 52, 53, 50, 50, 48, 52, 55, 55, 52, 52, 53, 50, 50, 48, 52, 48],
  },
  {
    id: "gwiazdka",
    tytul: "Migotliwa gwiazdka",
    opis: "Francuska melodia ludowa „Ah! vous dirai-je, maman”.",
    poziom: "latwy",
    nuty: [48, 48, 55, 55, 57, 57, 55, 53, 53, 52, 52, 50, 50, 48],
  },
  {
    id: "panie-janie",
    tytul: "Panie Janie",
    opis: "Kanon ludowy.",
    poziom: "latwy",
    nuty: [48, 50, 52, 48, 48, 50, 52, 48, 52, 53, 55, 52, 53, 55, 55, 57, 55, 53, 52, 48, 55, 57, 55, 53, 52, 48, 48, 43, 48, 48, 43, 48],
  },
  {
    id: "oda",
    tytul: "Oda do radości",
    opis: "Temat z IX symfonii Beethovena.",
    poziom: "latwy",
    nuty: [52, 52, 53, 55, 55, 53, 52, 50, 48, 48, 50, 52, 52, 50, 50, 52, 52, 53, 55, 55, 53, 52, 50, 48, 48, 50, 52, 50, 48, 48],
  },
  {
    id: "gama-g",
    tytul: "Gama G-dur",
    opis: "Z krzyżykiem fis, od g do g.",
    poziom: "sredni",
    nuty: [43, 45, 47, 48, 50, 52, 54, 55],
  },
  {
    id: "oda-g",
    tytul: "Oda do radości w G-dur",
    opis: "Ta sama melodia, wyżej, z fis.",
    poziom: "sredni",
    nuty: [59, 59, 60, 62, 62, 60, 59, 57, 55, 55, 57, 59, 59, 57, 57, 59, 59, 60, 62, 62, 60, 59, 57, 55, 55, 57, 59, 57, 55, 55],
  },
  {
    id: "chromatyczna",
    tytul: "Gama chromatyczna",
    opis: "Wszystkie półtony od E do e.",
    poziom: "trudny",
    nuty: [40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52],
  },
  {
    id: "oda-wysoko",
    tytul: "Oda do radości wysoko",
    opis: "Na dwóch najcieńszych strunach, h i e, w pierwszej pozycji.",
    poziom: "trudny",
    nuty: [64, 64, 65, 67, 67, 65, 64, 62, 60, 60, 62, 64, 64, 62, 62, 64, 64, 65, 67, 67, 65, 64, 62, 60, 60, 62, 64, 62, 60, 60],
  },
];

export const melodia = (id) => MELODIE.find((m) => m.id === id) || null;

// Gdzie zagrać nutę: najniższy próg w zakresie poziomu, przy remisie wyższa struna.
export function miejsceNuty(midi, poziom, dane) {
  const maks = { latwy: 3, sredni: 5, trudny: 12 }[poziom] ?? 12;
  const mozliwe = dane.miejsca.filter((m) => m.midi === midi && m.prog <= maks);
  if (!mozliwe.length) return null;
  return mozliwe.reduce((a, b) => (b.prog < a.prog || (b.prog === a.prog && b.struna < a.struna) ? b : a));
}
