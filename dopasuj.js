// Dopasowanie bieżącego ekranu do okna, tak żeby nigdy nie trzeba było przewijać.
// Ekrany są projektowane na jeden ekran; gdy coś się nie mieści (mały telefon, długi tekst),
// cały ekran jest proporcjonalnie zmniejszany (CSS zoom) do granicy SKALA_MIN.
//
// Zasady, żeby nic nie skakało:
// - nowy widok (wymiana dzieci ekranu, zmiana trasy, zmiana rozmiaru okna) liczy skalę od 1;
// - zmiany w środku tego samego widoku (kolejne pytanie, informacja po odpowiedzi) mogą skalę tylko zmniejszyć.

import { nadmiar, nastepnaSkala, SKALA_MIN } from "./dopasuj-rdzen.js";

let obszar = null;
let biezacy = null;
let skala = 1;
let odNowa = true;
let zaplanowane = false;

function ustaw(ekran, z, szer, wys) {
  ekran.style.zoom = z === 1 ? "" : String(z);
  ekran.style.width = `${szer / z}px`;
  ekran.style.height = `${wys / z}px`;
}

export function dopasujTeraz() {
  zaplanowane = false;
  if (!obszar) return;
  const ekran = obszar.querySelector(":scope > .ekran:not([hidden])");
  if (!ekran) return;
  const szer = obszar.clientWidth;
  const wys = obszar.clientHeight;
  if (!szer || !wys) return;
  if (ekran !== biezacy || odNowa) {
    biezacy = ekran;
    skala = 1;
  }
  odNowa = false;
  let z = skala;
  for (let i = 0; i < 6; i++) {
    ustaw(ekran, z, szer, wys);
    const stosunek = nadmiar({ wysTresci: ekran.scrollHeight, wysOkna: ekran.clientHeight, szerTresci: ekran.scrollWidth, szerOkna: ekran.clientWidth });
    const nastepna = nastepnaSkala(z, stosunek);
    if (nastepna === z) break;
    z = nastepna;
    if (z <= SKALA_MIN) {
      ustaw(ekran, z, szer, wys);
      break;
    }
  }
  skala = z;
  ekran.dataset.skala = z.toFixed(2);
}

export function zaplanujDopasowanie(odPoczatku = false) {
  if (odPoczatku) odNowa = true;
  if (zaplanowane) return;
  zaplanowane = true;
  requestAnimationFrame(dopasujTeraz);
}

export function uruchomDopasowanie(element) {
  obszar = element;
  if (typeof ResizeObserver === "function") new ResizeObserver(() => zaplanujDopasowanie(true)).observe(obszar);
  else window.addEventListener("resize", () => zaplanujDopasowanie(true));
  new MutationObserver((zmiany) => {
    let nowyWidok = false;
    for (const z of zmiany) {
      const cel = z.target;
      if (cel.parentElement === obszar && cel.classList.contains("ekran") && (z.type === "childList" || z.attributeName === "hidden")) nowyWidok = true;
    }
    zaplanujDopasowanie(nowyWidok);
  }).observe(obszar, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["hidden", "class", "open"] });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => zaplanujDopasowanie(true));
  zaplanujDopasowanie(true);
}
