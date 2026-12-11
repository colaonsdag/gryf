// Egzaminator: z kolejnych pomiarów mikrofonu ({hz, rms, tMs}) robi zdarzenia
// „uderzenie”, „nuta” (raz na uderzenie, gdy wysokość jest stabilna) i „cisza”.
// Czysty rdzeń: bez DOM i bez zegara; czas przychodzi w pomiarach.

const OKNO_STABILNOSCI_MS = 150; // mediana z pomiarów w tym oknie
const POMIAROW_DO_NUTY = 3;
const ROZRZUT_POLTONOW = 0.3; // 30 centów
const PROG_ZMIANY = 0.7; // półtonu: nowy dźwięk bez ciszy (legato)
const SKOK_GLOSNOSCI = 1.8; // tyle razy głośniej niż średnio przez ostatnie 150 ms
const PRZERWA_PO_UDERZENIU_MS = 200; // w tym czasie narastanie głośności nie jest nowym uderzeniem
const CISZA_MS = 100;
const MIN_RMS = 0.006;

export function nowyStanEgzaminatora() {
  return { ignorujDo: -Infinity, cicho: true, ciszaOd: null, ostatnieUderzenie: -Infinity, glosnosc: [], pomiary: [], wydana: null, zmiana: [] };
}

export function ignoruj(stan, doMs) {
  return { ...stan, ignorujDo: Math.max(stan.ignorujDo, doMs) };
}

function mediana(liczby) {
  const s = [...liczby].sort((a, b) => a - b);
  const p = s.length >> 1;
  return s.length % 2 ? s[p] : (s[p - 1] + s[p]) / 2;
}

function stabilna(pomiary) {
  if (pomiary.length < POMIAROW_DO_NUTY) return null;
  const ostatnie = pomiary.slice(-POMIAROW_DO_NUTY);
  if (ostatnie.at(-1).tMs - ostatnie[0].tMs > OKNO_STABILNOSCI_MS) return null;
  const m = ostatnie.map((p) => p.m);
  if (Math.max(...m) - Math.min(...m) > ROZRZUT_POLTONOW) return null;
  return mediana(m);
}

function nuta(med, tMs) {
  const midi = Math.round(med);
  return { typ: "nuta", midi, centy: Math.round((med - midi) * 100), tMs };
}

export function krokEgzaminatora(stan, { hz, rms, tMs, zagluszony = false }, { a4 = 440 } = {}) {
  // W tej chwili gra dźwięk interfejsu (brzęczyk „dobrze”/„źle”): pomiar pomijamy, stan zostaje bez zmian,
  // więc wybrzmiewająca struna nie zostanie potem policzona drugi raz.
  if (zagluszony) return { stan, zdarzenia: [] };
  // Aplikacja sama gra: słuchamy dopiero po wybrzmieniu, od czystej karty.
  if (tMs < stan.ignorujDo) {
    return { stan: { ...nowyStanEgzaminatora(), ignorujDo: stan.ignorujDo }, zdarzenia: [] };
  }
  const zdarzenia = [];
  const glosnosc = stan.glosnosc.filter((g) => tMs - g.tMs <= OKNO_STABILNOSCI_MS);
  const sredniaGlosnosc = glosnosc.length ? glosnosc.reduce((a, g) => a + g.rms, 0) / glosnosc.length : 0;
  glosnosc.push({ rms, tMs });
  let s = { ...stan, glosnosc };

  const slychac = hz > 0 && rms >= MIN_RMS;
  if (!slychac) {
    if (!s.cicho) {
      const ciszaOd = s.ciszaOd ?? tMs;
      if (tMs - ciszaOd >= CISZA_MS) {
        zdarzenia.push({ typ: "cisza", tMs });
        s = { ...s, cicho: true, ciszaOd: null, pomiary: [], wydana: null, zmiana: [] };
      } else s = { ...s, ciszaOd };
    }
    return { stan: s, zdarzenia };
  }

  const m = 69 + 12 * Math.log2(hz / a4);
  const skok = sredniaGlosnosc > 0 && rms >= SKOK_GLOSNOSCI * sredniaGlosnosc && tMs - s.ostatnieUderzenie >= PRZERWA_PO_UDERZENIU_MS;
  if (s.cicho || skok) {
    zdarzenia.push({ typ: "uderzenie", tMs });
    s = { ...s, cicho: false, ostatnieUderzenie: tMs, pomiary: [], wydana: null, zmiana: [] };
  }
  s = { ...s, ciszaOd: null, pomiary: [...s.pomiary, { m, tMs }].slice(-POMIAROW_DO_NUTY) };

  if (s.wydana === null) {
    const med = stabilna(s.pomiary);
    if (med !== null) {
      const n = nuta(med, tMs);
      zdarzenia.push(n);
      s = { ...s, wydana: n.midi };
    }
    return { stan: s, zdarzenia };
  }

  // Legato: ten sam strumień dźwięku, ale inna stabilna wysokość.
  const zmiana = Math.abs(m - s.wydana) >= PROG_ZMIANY ? [...s.zmiana, { m, tMs }].slice(-POMIAROW_DO_NUTY) : [];
  s = { ...s, zmiana };
  const med = stabilna(zmiana);
  if (med !== null && Math.round(med) !== s.wydana) {
    const n = nuta(med, tMs);
    zdarzenia.push({ typ: "uderzenie", tMs }, n);
    s = { ...s, ostatnieUderzenie: tMs, pomiary: zmiana, wydana: n.midi, zmiana: [] };
  }
  return { stan: s, zdarzenia };
}

// „dokladnie”: ten sam dźwięk z oktawą; „nazwa”: ta sama nazwa w dowolnej oktawie.
export function porownaj(midiZagrane, midiCel, tryb) {
  if (!Number.isInteger(midiZagrane) || !Number.isInteger(midiCel)) return false;
  if (tryb === "nazwa") return (((midiZagrane - midiCel) % 12) + 12) % 12 === 0;
  return midiZagrane === midiCel;
}

export function trybDla(trudnosc) {
  return trudnosc === "latwy" ? "nazwa" : "dokladnie";
}

// Gitara stale rozstrojona: trzy trafienia z rzędu odchylone o ponad 30 centów w tę samą stronę.
const PROG_ROZSTROJENIA = 30;
const ILE_DO_PODPOWIEDZI = 3;

export function nowyStanStroju() {
  return { kierunek: 0, ile: 0 };
}

export function krokStroju(stan, centy) {
  const kierunek = centy > PROG_ROZSTROJENIA ? 1 : centy < -PROG_ROZSTROJENIA ? -1 : 0;
  const ile = kierunek === 0 ? 0 : kierunek === stan.kierunek ? stan.ile + 1 : 1;
  return { stan: { kierunek, ile }, podpowiedz: ile >= ILE_DO_PODPOWIEDZI };
}
