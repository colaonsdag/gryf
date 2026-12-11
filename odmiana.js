// Polska odmiana po liczebniku: 1 punkt, 2–4 punkty (bez 12–14), 5+ punktów.
export function odmiana(n, jeden, kilka, wiele) {
  const a = Math.abs(n);
  if (a === 1) return jeden;
  const j = a % 10;
  const d = a % 100;
  return j >= 2 && j <= 4 && (d < 12 || d > 14) ? kilka : wiele;
}

export const punktow = (n) => `${n} ${odmiana(n, "punkt", "punkty", "punktów")}`;
