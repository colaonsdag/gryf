// Rachunki pięciolinii. Pozycja 0 to dolna linia, każdy krok to linia albo pole (e¹ = 0, f¹ = 1, g¹ = 2 ...).

// Pozycje linii dodanych, których nuta potrzebuje.
export function liniePomocnicze(pozycja) {
  const linie = [];
  if (pozycja >= 10) {
    for (let p = 10; p <= pozycja; p += 2) linie.push(p);
  } else if (pozycja <= -2) {
    for (let p = -2; p >= pozycja; p -= 2) linie.push(p);
  }
  return linie;
}

// Środek nuty w układzie znaków: y = 0 na drugiej linii od dołu, odstęp linii = 10.
export function ySrodka(pozycja) {
  return (2 - pozycja) * 5;
}
