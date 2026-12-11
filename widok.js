// Router ekranów: adres „#ekran/parametr/…”, przełączanie ekranów i zaznaczenie w nawigacji.
// Ekran: {id, element, wejdz(parametry: string[]), wyjdz()}. Ekran może mieć inne id trasy (np. „stroik” → zakładka „narzedzia”).

const ekrany = new Map();
const ZASTEPSTWA = { quizy: "cwicz", gryf: "poznaj" }; // dawne adresy z wersji 1
let aktualny = null;
let startowy = "start";

export function zarejestruj(ekran) {
  ekrany.set(ekran.id, ekran);
}

export function ustawStartowy(id) {
  startowy = id;
}

function dekoduj(tekst) {
  try {
    return decodeURIComponent(tekst);
  } catch {
    return tekst;
  }
}

export function idZAdresu(hash) {
  const [glowny, ...reszta] = hash.replace(/^#/, "").split("/").filter(Boolean);
  const id = ZASTEPSTWA[glowny] || glowny;
  return { id, parametry: reszta.map(dekoduj) };
}

export function idz(sciezka) {
  if (location.hash === `#${sciezka}`) pokaz();
  else location.hash = sciezka;
}

function zaznaczNawigacje(id) {
  const ekran = ekrany.get(id);
  const zakladka = (ekran && ekran.zakladka) || id;
  for (const a of document.querySelectorAll("[data-zakladka]")) {
    if (a.dataset.zakladka === zakladka) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  }
}

// Wołane przy każdej zmianie adresu (nie przy odświeżeniu tego samego), zanim nowy ekran wejdzie.
const przedZmiana = new Set();
let ostatniAdres = null;
export function przedZmianaEkranu(fn) {
  przedZmiana.add(fn);
  return () => przedZmiana.delete(fn);
}

export function pokaz() {
  let { id, parametry } = idZAdresu(location.hash);
  if (!ekrany.has(id)) {
    history.replaceState(null, "", `#${startowy}`);
    id = startowy;
    parametry = [];
  }
  const nowy = ekrany.get(id);
  const zmiana = aktualny !== nowy;
  if (aktualny && zmiana) {
    aktualny.wyjdz();
    aktualny.element.hidden = true;
  }
  nowy.element.hidden = false;
  if (zmiana) {
    nowy.element.classList.remove("ekran-wejscie");
    void nowy.element.offsetWidth;
    nowy.element.classList.add("ekran-wejscie");
    window.scrollTo({ top: 0 });
  }
  const adres = [id, ...parametry].join("/");
  if (adres !== ostatniAdres) {
    ostatniAdres = adres;
    for (const fn of przedZmiana) {
      try {
        fn(id, parametry);
      } catch (e) {
        console.error(e);
      }
    }
  }
  aktualny = nowy;
  zaznaczNawigacje(id);
  nowy.wejdz(parametry);
  document.title = nowy.tytul ? `${nowy.tytul} – Gryf` : "Gryf";
}

export function uruchomRouter() {
  window.addEventListener("hashchange", pokaz);
  pokaz();
}

export const aktualnyEkran = () => (aktualny ? aktualny.id : null);
