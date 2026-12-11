// Akademia: format lekcji i pytań, ocena odpowiedzi, odblokowywanie rozdziałów, gwiazdki Bossa.
// Czysty rdzeń: dane o dźwiękach (dzwieki.json) i losowość przychodzą parametrami.

export const PROG_ZALICZENIA = 70; // procent Bossa, który otwiera następny rozdział
export const DLUGOSC_BOSSA = 10;

export function gwiazdki(procent) {
  return procent >= 100 ? 3 : procent >= 85 ? 2 : procent >= PROG_ZALICZENIA ? 1 : 0;
}

const czyObiekt = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const calkowita = (v, od, do_) => Number.isInteger(v) && v >= od && v <= do_;

const miejsce = (dane, struna, prog) => dane.miejsca.find((m) => m.struna === struna && m.prog === prog) || null;
const zMidi = (dane, midi) => dane.miejsca.find((m) => m.midi === midi) || null;

// ——— Pytania ———
// wybor {tekst, opcje[], dobra}; nazwa {struna, prog}; nuta {midi, zapis?}; znajdz {klasa, struna, maxProg};
// struna {numer}; prog {prog, struna?}; dzwiek {midi}. Każde może mieć tekst i wyjasnienie.

export function sprawdzPytanie(p, dane) {
  const b = [];
  if (!czyObiekt(p)) return ["pytanie nie jest obiektem"];
  switch (p.typ) {
    case "wybor":
      if (typeof p.tekst !== "string" || !p.tekst) b.push("wybor: brak tekstu");
      if (!Array.isArray(p.opcje) || p.opcje.length < 2) b.push("wybor: za mało opcji");
      else if (!calkowita(p.dobra, 0, p.opcje.length - 1)) b.push("wybor: zły indeks dobrej odpowiedzi");
      break;
    case "nazwa":
      if (!miejsce(dane, p.struna, p.prog)) b.push(`nazwa: nie ma miejsca ${p.struna}-${p.prog}`);
      break;
    case "nuta":
    case "dzwiek":
      if (!zMidi(dane, p.midi)) b.push(`${p.typ}: dźwięku ${p.midi} nie ma na gryfie`);
      if (p.typ === "nuta" && p.zapis === "bemol" && !(zMidi(dane, p.midi) || {}).pieciolinia_b) b.push("nuta: ten dźwięk nie ma zapisu z bemolem");
      break;
    case "znajdz": {
      if (!calkowita(p.klasa, 0, 11) || !calkowita(p.struna, 1, 6) || !calkowita(p.maxProg, 0, 12)) b.push("znajdz: złe pola");
      else if (!dane.miejsca.some((m) => m.struna === p.struna && m.prog <= p.maxProg && m.klasa === p.klasa)) b.push("znajdz: tego dźwięku nie ma w zakresie");
      break;
    }
    case "struna":
      if (!calkowita(p.numer, 1, 6)) b.push("struna: zły numer");
      break;
    case "prog":
      if (!calkowita(p.prog, 0, 12) || (p.struna !== undefined && !calkowita(p.struna, 1, 6))) b.push("prog: złe pola");
      break;
    default:
      b.push(`nieznany typ pytania: ${p.typ}`);
  }
  return b;
}

export function klasaPytania(p, dane) {
  if (p.typ === "nazwa") return (miejsce(dane, p.struna, p.prog) || {}).klasa ?? null;
  if (p.typ === "nuta" || p.typ === "dzwiek") return (zMidi(dane, p.midi) || {}).klasa ?? null;
  if (p.typ === "znajdz") return p.klasa;
  return null;
}

// odpowiedz: indeks (wybor), klasa 0–11 (nazwa, nuta, dzwiek) albo {struna, prog} (znajdz, struna, prog).
export function ocenOdpowiedz(p, odpowiedz, dane) {
  if (odpowiedz === null || odpowiedz === undefined) return false;
  switch (p.typ) {
    case "wybor":
      return odpowiedz === p.dobra;
    case "nazwa":
    case "nuta":
    case "dzwiek":
      return odpowiedz === klasaPytania(p, dane);
    case "znajdz": {
      const m = czyObiekt(odpowiedz) ? miejsce(dane, odpowiedz.struna, odpowiedz.prog) : null;
      return Boolean(m && m.struna === p.struna && m.prog <= p.maxProg && m.klasa === p.klasa);
    }
    case "struna":
      return czyObiekt(odpowiedz) && odpowiedz.struna === p.numer;
    case "prog":
      return czyObiekt(odpowiedz) && odpowiedz.prog === p.prog && (p.struna === undefined || odpowiedz.struna === p.struna);
    default:
      return false;
  }
}

const NATURALNE = [0, 2, 4, 5, 7, 9, 11];

// Przyciski z nazwami dźwięków: 7 naturalnych, a 12, gdy rozdział uczy znaków albo odpowiedź ma znak.
export function przyciskiNazw(p, znaki, dane) {
  const k = klasaPytania(p, dane);
  const klasy = znaki || (k !== null && !NATURALNE.includes(k)) ? dane.klasy.map((x) => x.klasa) : NATURALNE;
  return klasy.map((klasa) => ({ klasa, przycisk: dane.klasy[klasa].przycisk }));
}

// Dobra odpowiedź słowami, do pokazania po błędzie.
export function poprawnaOdpowiedz(p, dane) {
  switch (p.typ) {
    case "wybor":
      return p.opcje[p.dobra];
    case "nazwa":
      return miejsce(dane, p.struna, p.prog).nazwa;
    case "nuta": {
      const m = zMidi(dane, p.midi);
      return p.zapis === "bemol" && m.nazwa_b ? m.nazwa_b : m.nazwa;
    }
    case "dzwiek":
      return zMidi(dane, p.midi).nazwa;
    case "znajdz": {
      const m = dane.miejsca.find((x) => x.struna === p.struna && x.prog <= p.maxProg && x.klasa === p.klasa);
      return `${m.nazwa}: struna ${m.struna}, próg ${m.prog}`;
    }
    case "struna":
      return `struna ${p.numer}`;
    case "prog":
      return p.struna === undefined ? `próg ${p.prog}` : `struna ${p.struna}, próg ${p.prog}`;
    default:
      return "";
  }
}

export function zapisNuty(p, dane) {
  const m = zMidi(dane, p.midi);
  if (!m) return null;
  return p.zapis === "bemol" && m.pieciolinia_b ? m.pieciolinia_b : m.pieciolinia;
}

// Co uczeń ćwiczył (dla powtórek i mapy opanowania); null, gdy pytanie nie dotyczy dźwięku.
export function kluczPytania(p, odpowiedz, dane) {
  if (p.typ === "nazwa") return `miejsce:${p.struna}-${p.prog}`;
  if (p.typ === "nuta") {
    const z = zapisNuty(p, dane);
    return z ? `nuta:${z.pozycja}:${z.znak || "-"}` : null;
  }
  if (p.typ === "dzwiek") return `sluch:${klasaPytania(p, dane)}`;
  if (p.typ === "znajdz" && czyObiekt(odpowiedz) && ocenOdpowiedz(p, odpowiedz, dane)) return `miejsce:${odpowiedz.struna}-${odpowiedz.prog}`;
  return null;
}

// ——— Lekcje ———
// Kroki: wyjasnienie {tytul, tekst[], ilustracja?, odnosnik? {adres: "#…", tekst}}; pokaz {tytul, tekst[], animacja {rodzaj: gryf|pieciolinia, kolejno[]}};
// sprobuj {pytanie}; test {pytania[]}.

function sprawdzIlustracje(il, dane) {
  if (il === undefined) return [];
  if (!czyObiekt(il)) return ["ilustracja nie jest obiektem"];
  if (il.rodzaj === "gryf") {
    const kropki = il.kropki || [];
    if (kropki.some((k) => !miejsce(dane, k.struna, k.prog))) return ["ilustracja: kropka poza gryfem"];
    // Litera, która wygląda jak nazwa dźwięku, musi pasować do dźwięku w tym miejscu (bez wielkości liter i znaków oktawy, np. e¹).
    const zla = kropki.find((k) => typeof k.litera === "string" && /^[a-h]/i.test(k.litera) && ![miejsce(dane, k.struna, k.prog).nazwa, miejsce(dane, k.struna, k.prog).nazwa_b].includes(k.litera.toLowerCase().replace(/[^a-z]/g, "")));
    return zla ? [`ilustracja: litera ${zla.litera} nie pasuje do miejsca ${zla.struna}-${zla.prog}`] : [];
  }
  if (il.rodzaj === "pieciolinia") return (il.nuty || []).every((n) => zMidi(dane, typeof n === "number" ? n : n.midi)) ? [] : ["ilustracja: nuta poza gryfem"];
  if (il.rodzaj === "maskotka") return [];
  return [`nieznana ilustracja: ${il.rodzaj}`];
}

export function sprawdzLekcje(lekcja, dane) {
  const b = [];
  if (!czyObiekt(lekcja) || typeof lekcja.id !== "string" || typeof lekcja.tytul !== "string") return ["lekcja: brak id lub tytułu"];
  if (!Array.isArray(lekcja.kroki) || lekcja.kroki.length === 0) return [`${lekcja.id}: brak kroków`];
  lekcja.kroki.forEach((k, i) => {
    const gdzie = `${lekcja.id} krok ${i + 1}`;
    if (!czyObiekt(k)) return b.push(`${gdzie}: nie jest obiektem`);
    if (k.typ === "wyjasnienie" || k.typ === "pokaz") {
      if (typeof k.tytul !== "string" || !Array.isArray(k.tekst) || k.tekst.length === 0) b.push(`${gdzie}: brak tytułu lub tekstu`);
      if (k.odnosnik !== undefined && !(czyObiekt(k.odnosnik) && typeof k.odnosnik.adres === "string" && k.odnosnik.adres.startsWith("#") && typeof k.odnosnik.tekst === "string" && k.odnosnik.tekst)) b.push(`${gdzie}: odnośnik musi mieć adres ekranu (#…) i tekst`);
      b.push(...sprawdzIlustracje(k.ilustracja, dane).map((x) => `${gdzie}: ${x}`));
      if (k.typ === "pokaz") {
        const a = k.animacja;
        if (!czyObiekt(a) || !Array.isArray(a.kolejno) || a.kolejno.length === 0) b.push(`${gdzie}: brak animacji`);
        else if (a.rodzaj === "gryf" && a.kolejno.some((m) => !miejsce(dane, m.struna, m.prog))) b.push(`${gdzie}: animacja poza gryfem`);
        else if (a.rodzaj === "pieciolinia" && a.kolejno.some((midi) => !zMidi(dane, midi))) b.push(`${gdzie}: animacja: nuta poza gryfem`);
        else if (a.rodzaj !== "gryf" && a.rodzaj !== "pieciolinia") b.push(`${gdzie}: nieznana animacja`);
      }
    } else if (k.typ === "sprobuj") {
      b.push(...sprawdzPytanie(k.pytanie, dane).map((x) => `${gdzie}: ${x}`));
      b.push(...sprawdzIlustracje(k.pytanie && k.pytanie.ilustracja, dane).map((x) => `${gdzie}: ${x}`));
    } else if (k.typ === "test") {
      if (!Array.isArray(k.pytania) || k.pytania.length === 0) b.push(`${gdzie}: test bez pytań`);
      else k.pytania.forEach((p, j) => b.push(...sprawdzPytanie(p, dane).map((x) => `${gdzie}, pytanie ${j + 1}: ${x}`)));
    } else b.push(`${gdzie}: nieznany typ kroku ${k.typ}`);
  });
  return b;
}

// ——— Stan rozdziałów ———

export function poprawAkademie(a) {
  const wynik = { lekcje: {}, bossy: {} };
  if (!czyObiekt(a)) return wynik;
  if (czyObiekt(a.lekcje)) for (const [id, v] of Object.entries(a.lekcje)) if (v) wynik.lekcje[id] = v;
  if (czyObiekt(a.bossy)) {
    for (const [id, v] of Object.entries(a.bossy)) {
      if (!czyObiekt(v)) continue;
      const procent = Math.max(0, Math.min(100, Number(v.procent) || 0));
      wynik.bossy[id] = { procent, gwiazdki: Math.max(0, Math.min(3, Math.round(Number(v.gwiazdki) || 0))) };
    }
  }
  return wynik;
}

export function stanRozdzialow(rozdzialy, akademia) {
  const a = poprawAkademie(akademia);
  let otwarty = true;
  return rozdzialy.map((r) => {
    const boss = Object.hasOwn(a.bossy, r.id) ? a.bossy[r.id] : null;
    const stan = {
      id: r.id,
      otwarty,
      lekcjeZrobione: r.lekcje.filter((l) => Object.hasOwn(a.lekcje, l.id)).length,
      lekcjiRazem: r.lekcje.length,
      procent: boss ? boss.procent : null,
      gwiazdki: boss ? boss.gwiazdki : 0,
      zaliczony: Boolean(boss && boss.procent >= PROG_ZALICZENIA),
    };
    otwarty = otwarty && stan.zaliczony;
    return stan;
  });
}

// Co dalej: pierwsza niezrobiona lekcja w otwartych rozdziałach albo Boss rozdziału, w którym lekcje są zrobione.
export function nastepnaLekcja(rozdzialy, akademia) {
  const a = poprawAkademie(akademia);
  const stany = stanRozdzialow(rozdzialy, a);
  for (let i = 0; i < rozdzialy.length; i++) {
    if (!stany[i].otwarty) break;
    const r = rozdzialy[i];
    const l = r.lekcje.find((x) => !Object.hasOwn(a.lekcje, x.id));
    if (l) return { rozdzial: r.id, lekcja: l.id };
    if (!stany[i].zaliczony) return { rozdzial: r.id, lekcja: null, boss: true };
  }
  return null;
}

// Następny krok jako odnośnik: {adres, tytul, rozdzial, boss} albo null, gdy wszystko zaliczone.
export function coDalej(rozdzialy, akademia) {
  const n = nastepnaLekcja(rozdzialy, akademia);
  if (!n) return null;
  const rozdzial = rozdzialy.find((r) => r.id === n.rozdzial);
  if (n.boss) return { adres: `#akademia/${rozdzial.id}/boss`, tytul: `Boss rozdziału ${rozdzial.numer}`, rozdzial, boss: true };
  const lekcja = rozdzial.lekcje.find((l) => l.id === n.lekcja);
  return { adres: `#akademia/${rozdzial.id}/${lekcja.id}`, tytul: lekcja.tytul, rozdzial, boss: false };
}

// Boss: do 10 różnych pytań z puli, w losowej kolejności.
export function losujBossa(pula, rng, ile = DLUGOSC_BOSSA) {
  const kopia = [...pula];
  for (let i = kopia.length - 1; i > 0; i--) {
    const j = Math.min(i, Math.floor(rng() * (i + 1)));
    [kopia[i], kopia[j]] = [kopia[j], kopia[i]];
  }
  return kopia.slice(0, ile);
}
