// Dopasowanie ekranu do okna bez przewijania: czysta matematyka, bez DOM.
// Treść o naturalnym rozmiarze (przy danej skali) ma się zmieścić w oknie; skala to CSS zoom.

export const SKALA_MIN = 0.5;
const ZAPAS = 0.995; // odrobina luzu na zaokrąglenia pikseli

// Ile razy treść jest większa od okna (1 = mieści się dokładnie, >1 = wystaje).
export function nadmiar({ wysTresci, wysOkna, szerTresci, szerOkna }) {
  const pion = wysOkna > 0 ? wysTresci / wysOkna : 1;
  const poziom = szerOkna > 0 ? szerTresci / szerOkna : 1;
  return Math.max(pion, poziom);
}

// Następna skala po pomiarze przy skali `obecna`. Zwraca tę samą, gdy treść się mieści.
export function nastepnaSkala(obecna, stosunek, min = SKALA_MIN) {
  if (!(stosunek > 1.002)) return obecna;
  return Math.max(min, Math.min(obecna, (obecna / stosunek) * ZAPAS));
}
