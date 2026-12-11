// Szyna zdarzeń: moduły zgłaszają odpowiedzi, ukończenia i nagrody; inne słuchają. Bez zależności.

const sluchacze = new Map();

export function nasluchuj(typ, fn) {
  if (!sluchacze.has(typ)) sluchacze.set(typ, new Set());
  sluchacze.get(typ).add(fn);
  return () => sluchacze.get(typ).delete(fn);
}

export function zglos(typ, dane) {
  const zbior = sluchacze.get(typ);
  if (!zbior) return;
  for (const fn of [...zbior]) {
    try {
      fn(dane);
    } catch (blad) {
      console.error(`Błąd słuchacza „${typ}”:`, blad);
    }
  }
}
