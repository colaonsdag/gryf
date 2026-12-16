// Zgodność ze starszymi telefonami: iPhone z iOS 13.4–15.3, Android z WebView/Chrome 80–97.
// Dokłada tylko te funkcje, których przeglądarka nie ma. Na nowych telefonach nic się nie zmienia.
// Musi być wczytany jako pierwszy (pierwszy import w app.js), zanim ruszy reszta aplikacji.

// structuredClone (iOS 15.4, Chrome 98): klonujemy tylko dane postępów, czyli zwykły JSON.
export function klonuj(wartosc) {
  return wartosc === undefined ? undefined : JSON.parse(JSON.stringify(wartosc));
}

// Object.hasOwn (iOS 15.4, Chrome 93).
export function maWlasna(obiekt, klucz) {
  return Object.prototype.hasOwnProperty.call(Object(obiekt), klucz);
}

// Array.prototype.at (iOS 15.4, Chrome 92).
export function naPozycji(indeks) {
  const n = Math.trunc(Number(indeks)) || 0;
  const i = n < 0 ? this.length + n : n;
  return i < 0 || i >= this.length ? undefined : this[i];
}

// replaceChildren (iOS 14, Chrome 86).
export function zamienDzieci(...wezly) {
  while (this.lastChild) this.removeChild(this.lastChild);
  if (wezly.length) this.append(...wezly);
}

// getFloatTimeDomainData (iOS 14.5): bajty 0–255 analizatora, 128 to cisza.
export function probkiZBajtow(bajty, wynik) {
  const n = Math.min(bajty.length, wynik.length);
  for (let i = 0; i < n; i++) wynik[i] = (bajty[i] - 128) / 128;
}

function dolozJesliBrak(obiekt, nazwa, wartosc) {
  if (!obiekt || typeof obiekt[nazwa] === "function") return;
  try {
    Object.defineProperty(obiekt, nazwa, { value: wartosc, configurable: true, writable: true, enumerable: false });
  } catch {
    // obiekt zamrożony: zostawiamy bez zmian
  }
}

export function uzupelnijBraki(swiat = globalThis) {
  dolozJesliBrak(swiat, "structuredClone", klonuj);
  dolozJesliBrak(swiat.Object, "hasOwn", maWlasna);
  dolozJesliBrak(swiat.Array && swiat.Array.prototype, "at", naPozycji);

  for (const nazwa of ["Element", "Document", "DocumentFragment"]) {
    dolozJesliBrak(swiat[nazwa] && swiat[nazwa].prototype, "replaceChildren", zamienDzieci);
  }

  // Blob.text (iOS 14, Chrome 76): wczytywanie kopii postępów z pliku.
  dolozJesliBrak(swiat.Blob && swiat.Blob.prototype, "text", function () {
    return new Promise((gotowe, blad) => {
      const czytnik = new FileReader();
      czytnik.onload = () => gotowe(czytnik.result);
      czytnik.onerror = () => blad(czytnik.error);
      czytnik.readAsText(this);
    });
  });

  // MediaQueryList (iOS 13): zamiast addEventListener("change") jest tylko addListener.
  const mql = swiat.MediaQueryList && swiat.MediaQueryList.prototype;
  if (mql && typeof mql.addEventListener !== "function" && typeof mql.addListener === "function") {
    dolozJesliBrak(mql, "addEventListener", function (rodzaj, sluchacz) {
      if (rodzaj === "change") this.addListener(sluchacz);
    });
    dolozJesliBrak(mql, "removeEventListener", function (rodzaj, sluchacz) {
      if (rodzaj === "change") this.removeListener(sluchacz);
    });
  }

  // Dźwięk w starszym Safari (tylko webkitAudioContext, do iOS 14.4).
  dolozJesliBrak(swiat.AudioBuffer && swiat.AudioBuffer.prototype, "copyToChannel", function (zrodlo, kanal, od = 0) {
    this.getChannelData(kanal).set(zrodlo, od);
  });
  dolozJesliBrak(swiat.AnalyserNode && swiat.AnalyserNode.prototype, "getFloatTimeDomainData", function (wynik) {
    const bajty = new Uint8Array(wynik.length);
    this.getByteTimeDomainData(bajty);
    probkiZBajtow(bajty, wynik);
  });
  // Stare connect() nie zwracało węzła docelowego, więc łańcuch a.connect(b).connect(c) się wywracał.
  const wezel = swiat.AudioNode && swiat.AudioNode.prototype;
  if (wezel && !swiat.AudioContext && swiat.webkitAudioContext && !wezel.connect.__gryf) {
    const polacz = wezel.connect;
    const nowe = function (cel, ...reszta) {
      const wynik = polacz.call(this, cel, ...reszta);
      return wynik === undefined ? cel : wynik;
    };
    nowe.__gryf = true;
    Object.defineProperty(wezel, "connect", { value: nowe, configurable: true, writable: true, enumerable: false });
  }
}

uzupelnijBraki();
