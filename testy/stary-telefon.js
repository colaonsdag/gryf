// Udawany starszy telefon: iPhone z iOS 13.4–15.3 albo Android z WebView 80–97.
// Ten skrypt wykonuje się w przeglądarce testowej przed kodem aplikacji i zabiera jej funkcje,
// których takie telefony nie mają (wersje według danych MDN o zgodności przeglądarek).
// Włączenie: GRYF_STARY_TELEFON=1 npm run przegladarka (albo npm run przegladarka:stary).

export function udajStaryTelefon() {
  const usun = (obiekt, nazwa) => {
    if (!obiekt) return;
    try {
      Object.defineProperty(obiekt, nazwa, { value: undefined, configurable: true, writable: true });
      delete obiekt[nazwa];
    } catch {
      // nie da się usunąć: zostawiamy
    }
  };
  // iOS 15.4, Chrome 98
  usun(globalThis, "structuredClone");
  // iOS 15.4, Chrome 93
  usun(Object, "hasOwn");
  // iOS 15.4, Chrome 92
  usun(Array.prototype, "at");
  usun(String.prototype, "at");
  // iOS 14, Chrome 86
  usun(Element.prototype, "replaceChildren");
  usun(Document.prototype, "replaceChildren");
  usun(DocumentFragment.prototype, "replaceChildren");
  // iOS 14, Chrome 76: Blob.text (wczytywanie kopii z pliku)
  usun(Blob.prototype, "text");
  // iOS 14: MediaQueryList ma tylko addListener/removeListener (EventTarget dopiero od iOS 14).
  if (window.MediaQueryList) {
    Object.defineProperty(MediaQueryList.prototype, "addEventListener", { value: undefined, configurable: true, writable: true });
    Object.defineProperty(MediaQueryList.prototype, "removeEventListener", { value: undefined, configurable: true, writable: true });
  }
  // iOS 15.4: element <dialog> jest nieznanym elementem, bez showModal, close i własnego wyglądu.
  if (window.HTMLDialogElement) {
    for (const n of ["showModal", "show", "close"]) usun(HTMLDialogElement.prototype, n);
    // Bez wbudowanego stylu dialog wyglądałby jak zwykły blok; tu zdejmujemy ukrywanie i pozycjonowanie.
    // Arkusz CSSOM, bo zasady CSP aplikacji blokują wstawiany <style>.
    const arkusz = new CSSStyleSheet();
    arkusz.replaceSync("dialog{display:block;position:static;inset:auto;margin:0;max-width:none;max-height:none;}");
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, arkusz];
  }
  // iOS 14.5: tylko webkitAudioContext, bez copyToChannel i getFloatTimeDomainData.
  if (window.AudioContext) {
    window.webkitAudioContext = window.AudioContext;
    usun(window, "AudioContext");
  }
  if (window.AudioBuffer) usun(AudioBuffer.prototype, "copyToChannel");
  if (window.AnalyserNode) usun(AnalyserNode.prototype, "getFloatTimeDomainData");
  // iOS 15.2 (navigator.storage), iOS 18.4 (wakeLock): aplikacja już je sprawdza, ale zabieramy dla pewności.
  usun(Navigator.prototype, "storage");
  usun(Navigator.prototype, "wakeLock");
}

// Owija przeglądarkę Playwright: każdy nowy kontekst dostaje udawany starszy telefon.
export function staryTelefonWKazdymKontekscie(przegladarka) {
  const oryginal = przegladarka.newContext.bind(przegladarka);
  przegladarka.newContext = async (...argumenty) => {
    const kontekst = await oryginal(...argumenty);
    await kontekst.addInitScript(udajStaryTelefon);
    return kontekst;
  };
  return przegladarka;
}

export const czyStaryTelefon = () => process.env.GRYF_STARY_TELEFON === "1";
