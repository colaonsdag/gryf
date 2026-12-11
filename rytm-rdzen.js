// Rytm z metronomem: plan uderzeń, ocena, czy dźwięk padł na czas, i podsumowanie z tendencją.
// Czysty rdzeń: wszystkie czasy w milisekundach jednego zegara, podawane z zewnątrz.

export const TEMPO = Object.freeze({ latwy: 60, sredni: 72, trudny: 90 });
export const TOLERANCJA_MS = Object.freeze({ latwy: 180, sredni: 120, trudny: 80 });
const PROG_TENDENCJI_MS = 40;

// takty po taktach wstępu; cele na „raz” każdego taktu albo (naKazda) na każdą ćwierćnutę.
export function planRytmu({ startMs, tempo, takty, metrum = 4, taktyWstepu = 1, naKazda = false }) {
  const okresMs = 60000 / tempo;
  const ile = (taktyWstepu + takty) * metrum;
  const uderzenia = Array.from({ length: ile }, (_, i) => startMs + i * okresMs);
  const wstep = uderzenia.slice(0, taktyWstepu * metrum);
  const cele = uderzenia.slice(taktyWstepu * metrum).filter((_, i) => naKazda || i % metrum === 0);
  return { okresMs, metrum, uderzenia, wstep, cele, koniecMs: startMs + ile * okresMs };
}

export function ocenUderzenie(tMs, celeMs, tolerancjaMs) {
  let indeks = 0;
  for (let i = 1; i < celeMs.length; i++) if (Math.abs(tMs - celeMs[i]) < Math.abs(tMs - celeMs[indeks])) indeks = i;
  const odchylenieMs = Math.round(tMs - celeMs[indeks]);
  return { indeks, odchylenieMs, trafienie: Math.abs(odchylenieMs) <= tolerancjaMs };
}

export function nowyStanRytmu(liczbaCeli) {
  return { wyniki: Array.from({ length: liczbaCeli }, () => null) };
}

// Uderzenie dalej niż pół miary od najbliższego celu albo drugie w ten sam cel jest pomijane (wynik null).
export function zapiszUderzenie(stan, { tMs, dobraNuta }, celeMs, tolerancjaMs, okresMs) {
  if (celeMs.length === 0) return { stan, wynik: null };
  const o = ocenUderzenie(tMs, celeMs, tolerancjaMs);
  if (Math.abs(o.odchylenieMs) > okresMs / 2 || stan.wyniki[o.indeks] !== null) return { stan, wynik: null };
  const wynik = { ...o, dobraNuta: Boolean(dobraNuta) };
  const wyniki = [...stan.wyniki];
  wyniki[o.indeks] = wynik;
  return { stan: { ...stan, wyniki }, wynik };
}

export function podsumujRytm(stan) {
  const razem = stan.wyniki.length;
  const oddane = stan.wyniki.filter(Boolean);
  const trafione = oddane.filter((w) => w.trafienie && w.dobraNuta).length;
  const srednie = oddane.length ? Math.round(oddane.reduce((a, w) => a + w.odchylenieMs, 0) / oddane.length) : 0;
  return {
    trafione,
    razem,
    procent: razem ? Math.round((100 * trafione) / razem) : 0,
    srednieOdchylenieMs: srednie,
    tendencja: srednie >= PROG_TENDENCJI_MS ? "spoznienie" : srednie <= -PROG_TENDENCJI_MS ? "pospiech" : null,
  };
}

export function ocenaUderzenia({ odchylenieMs, trafienie }, tolerancjaMs) {
  if (!trafienie) return odchylenieMs < 0 ? "Za wcześnie" : "Za późno";
  if (Math.abs(odchylenieMs) <= tolerancjaMs / 3) return "Idealnie!";
  return odchylenieMs < 0 ? "Trochę za wcześnie" : "Trochę za późno";
}
