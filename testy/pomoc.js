// Pomocniki testów: deterministyczna losowość i dane aplikacji.
import { readFileSync } from "node:fs";

export function rng(ziarno = 1) {
  let a = ziarno >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const dane = JSON.parse(readFileSync(new URL("../dzwieki.json", import.meta.url)));
