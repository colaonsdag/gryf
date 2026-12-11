// „Zagraj nutę”: zadania, polecenia i ocena tego, co usłyszał egzaminator. Czysty rdzeń.

import { POZIOMY, sprawdzTrudnosc, miejscaPoziomu, klasySluchu } from "./trudnosc-rdzen.js";
import { losujRunde, nazwaDzwieku } from "./quiz-rdzen.js";
import { porownaj, trybDla } from "./egzaminator-rdzen.js";

export const ODCHYLENIE_PODPOWIEDZI = 30; // centów: tyle wystarczy, żeby podpowiedzieć strojenie

// 10 miejsc na gryfie z zakresu poziomu, ważonych opanowaniem (jak w quizie „Który próg?”).
export function zadaniaGraj(trudnosc, dane, rng, waga = () => 1) {
  return losujRunde("progi", trudnosc, dane, rng, waga).map((p) => ({
    struna: p.struna,
    prog: p.prog,
    midi: p.midi,
    klasa: p.klasa,
    zapis: p.zapis,
    umiejetnosc: `miejsce:${p.struna}-${p.prog}`,
  }));
}

// Echo: aplikacja gra dźwięk, uczeń powtarza go na gitarze (dowolna struna). Dźwięki z klas słuchu poziomu,
// tylko takie, które da się zagrać w zakresie progów poziomu; nigdy ten sam dźwięk dwa razy pod rząd.
export function zadaniaEcho(trudnosc, dane, rng, waga = () => 1) {
  const t = sprawdzTrudnosc(trudnosc);
  const klasy = klasySluchu(t);
  const poMidi = new Map();
  for (const m of miejscaPoziomu(t, dane)) {
    if (!klasy.includes(m.klasa)) continue;
    const byl = poMidi.get(m.midi);
    if (!byl || m.prog < byl.prog) poMidi.set(m.midi, m);
  }
  const kandydaci = [...poMidi.values()];
  const wynik = [];
  let poprzedni = null;
  for (let n = 0; n < 10; n++) {
    const mozliwi = kandydaci.filter((m) => m.midi !== poprzedni);
    const wagi = mozliwi.map((m) => Math.max(0.05, Number(waga(`sluch:${m.klasa}`)) || 1));
    let r = rng() * wagi.reduce((a, b) => a + b, 0);
    let i = 0;
    while (i < wagi.length - 1 && (r -= wagi[i]) >= 0) i++;
    const m = mozliwi[i];
    poprzedni = m.midi;
    wynik.push({ rodzaj: "echo", struna: m.struna, prog: m.prog, midi: m.midi, klasa: m.klasa, zapis: "krzyzyk", umiejetnosc: `sluch:${m.klasa}` });
  }
  return wynik;
}

export function opisZadania(zadanie, trudnosc, dane) {
  const nazwa = nazwaDzwieku({ ...zadanie, rodzaj: "progi" }, dane);
  if (zadanie.rodzaj === "echo") return { tekst: "Zagraj dźwięk, który słyszysz", nazwa, pokazNazwe: false };
  const pokazNazwe = sprawdzTrudnosc(trudnosc) === "latwy";
  return {
    tekst: pokazNazwe ? `Zagraj ${nazwa} na strunie ${zadanie.struna}` : `Zagraj tę nutę na strunie ${zadanie.struna}`,
    nazwa,
    pokazNazwe,
  };
}

export function limitGrania(trudnosc) {
  return Math.ceil(POZIOMY[sprawdzTrudnosc(trudnosc)].czasS * 1.5);
}

export function nowyStanZadania() {
  return { proby: 0, zaliczone: false, zgloszone: false };
}

function nazwaKlasy(midi, dane) {
  const k = dane.klasy[((midi % 12) + 12) % 12];
  return k.nazwa_b ? `${k.nazwa}/${k.nazwa_b}` : k.nazwa;
}

// Jedno zdarzenie „nuta” z egzaminatora. wynik.zglos mówi, co oddać silnikowi postępu:
// pierwsza próba (dobra albo zła) jest zgłaszana, kolejne już nie.
export function krokZadania(stan, zdarzenie, zadanie, trudnosc, dane) {
  if (stan.zaliczone) return { stan, wynik: null };
  const dobrze = porownaj(zdarzenie.midi, zadanie.midi, trybDla(trudnosc));
  const zglos = stan.zgloszone ? null : { dobrze };
  const nowy = { proby: stan.proby + 1, zaliczone: dobrze, zgloszone: true };
  let komunikat;
  if (dobrze) komunikat = "Dobrze!";
  else {
    const cel = opisZadania(zadanie, trudnosc, dane).nazwa;
    const roznica = zdarzenie.midi - zadanie.midi;
    if (roznica % 12 === 0) komunikat = `To ${cel}, ale o ${Math.abs(roznica) === 12 ? "oktawę" : `${Math.abs(roznica) / 12} oktawy`} ${roznica < 0 ? "niżej" : "wyżej"}.`;
    else komunikat = `Słychać ${nazwaKlasy(zdarzenie.midi, dane)}. Szukamy ${cel}.`;
  }
  return { stan: nowy, wynik: { dobrze, zglos, komunikat, centy: zdarzenie.centy } };
}
