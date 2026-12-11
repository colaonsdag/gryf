// Trzy poziomy trudności wspólne dla quizów, gier i bossów. Czyste dane i rachunki.

export const TRUDNOSCI = ["latwy", "sredni", "trudny"];

export const POZIOMY = Object.freeze({
  latwy: Object.freeze({ nazwa: "łatwy", mnoznik: 1, czasS: 20, kolory: "pelne", maxProg: 3, znaki: false, opis: "I pozycja, dźwięki bez znaków, z kolorami" }),
  sredni: Object.freeze({ nazwa: "średni", mnoznik: 2, czasS: 10, kolory: "blade", maxProg: 5, znaki: true, opis: "do V progu, z krzyżykami i bemolami" }),
  trudny: Object.freeze({ nazwa: "trudniejszy", mnoznik: 3, czasS: 5, kolory: "brak", maxProg: 12, znaki: true, opis: "cały gryf do XII progu, bez podpowiedzi" }),
});

export function sprawdzTrudnosc(x) {
  return TRUDNOSCI.includes(x) ? x : "latwy";
}

export function miejscaPoziomu(trudnosc, dane) {
  const p = POZIOMY[sprawdzTrudnosc(trudnosc)];
  return dane.miejsca.filter((m) => m.prog <= p.maxProg && (p.znaki || m.nazwa_b === null));
}

const SLUCH = { latwy: [0, 2, 4, 5, 7], sredni: [0, 2, 4, 5, 7, 9, 11], trudny: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] };

export function klasySluchu(trudnosc) {
  return SLUCH[sprawdzTrudnosc(trudnosc)].slice();
}
