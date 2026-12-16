// Wygenerowane przez narzedzia/publikuj.mjs. Nie edytuj.
const SKROT = "d275d73f968eb17a";
const PLIKI = ["akademia-rdzen.js", "akademia/index.js", "akademia/r1.js", "akademia/r2.js", "akademia/r3.js", "akademia/r4.js", "akademia/r5.js", "akademia/r6.js", "akademia/r7.js", "app.js", "audio.js", "czcionki/OFL-Bricolage-Grotesque.txt", "czcionki/OFL-Nunito.txt", "czcionki/bricolage-latin-ext.woff2", "czcionki/bricolage-latin.woff2", "czcionki/nunito-latin-ext.woff2", "czcionki/nunito-latin.woff2", "dom.js", "dopasuj-rdzen.js", "dopasuj.js", "dzwieki-ui.js", "dzwieki.json", "egzaminator-rdzen.js", "ekran.js", "ekrany/akademia.js", "ekrany/blitz.js", "ekrany/cwicz.js", "ekrany/graj.js", "ekrany/lekcja.js", "ekrany/lot.js", "ekrany/narzedzia.js", "ekrany/pojedynek.js", "ekrany/postepy.js", "ekrany/pytanie-akademii.js", "ekrany/rytm.js", "ekrany/sciezka.js", "ekrany/start.js", "ekrany/szybkie-pytanie.js", "graj-rdzen.js", "gry-rdzen.js", "gryf.js", "ikony.js", "ikony/ikona-180.png", "ikony/ikona-192.png", "ikony/ikona-512.png", "index.html", "lot-rdzen.js", "magazyn-rdzen.js", "magazyn.js", "manifest.webmanifest", "maskotka.js", "melodie.js", "metronom-rdzen.js", "metronom-worker.js", "metronom.js", "mikrofon.js", "odmiana.js", "pamiec.js", "pieciolinia-rdzen.js", "pieciolinia.js", "postep-rdzen.js", "postep.js", "poznaj.js", "quiz-rdzen.js", "quizy.js", "rytm-rdzen.js", "stroik-rdzen.js", "stroik.js", "struna.js", "style.css", "sw-rdzen.js", "telefon-rdzen.js", "telefon.js", "trudnosc-rdzen.js", "ui.js", "widok.js", "wysokosc.js", "zdarzenia.js", "zgodnosc.js", "znaki.js"];

// Rachunki service workera bez przeglądarki: nazwy pamięci i wybór źródła odpowiedzi.
// Ten plik jest wklejany do sw.js przy publikacji, więc nie ma tu żadnych dołączanych modułów.

const PRZEDROSTEK = "gryf-";

function nazwaPamieci(skrot) {
  return PRZEDROSTEK + skrot;
}

// Pamięci do usunięcia: tylko własne (z przedrostkiem) i tylko inne niż bieżąca.
function pamieciDoUsuniecia(nazwy, biezaca) {
  return Array.from(nazwy || []).filter((n) => typeof n === "string" && n.startsWith(PRZEDROSTEK) && n !== biezaca);
}

// Ścieżka pliku względem zakresu service workera albo null (inne źródło, adres poza zakresem).
function plikZAdresu(adres, zakres) {
  let a;
  let z;
  try {
    a = new URL(adres);
    z = new URL(zakres);
  } catch {
    return null;
  }
  if (a.origin !== z.origin) return null;
  const baza = z.pathname.endsWith("/") ? z.pathname : z.pathname + "/";
  if (!a.pathname.startsWith(baza)) return null;
  let reszta = a.pathname.slice(baza.length);
  try {
    reszta = decodeURIComponent(reszta);
  } catch {
    return null;
  }
  return reszta === "" ? "index.html" : reszta;
}

// Czy odpowiedź ma przyjść z pamięci telefonu (tylko GET i tylko pliki z listy wydania).
function strategia({ metoda, adres, zakres, pliki }) {
  if (metoda !== "GET") return { zrodlo: "siec" };
  const plik = plikZAdresu(adres, zakres);
  if (plik === null || !Array.from(pliki || []).includes(plik)) return { zrodlo: "siec" };
  return { zrodlo: "pamiec", plik };
}

const NAZWA = nazwaPamieci(SKROT);

// Stronę startową bierzemy spod adresu folderu: część hostingów przekierowuje „index.html”,
// a przekierowanej odpowiedzi przeglądarka nie otworzy bez internetu.
const adresPliku = (p) => new URL(p === "index.html" ? "./" : p, self.registration.scope).href;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(NAZWA).then((cache) =>
      cache
        .addAll(PLIKI.map((p) => new Request(adresPliku(p), { cache: "reload" })))
        .catch((blad) => caches.delete(NAZWA).then(() => Promise.reject(blad)))
    )
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((klucze) => Promise.all(pamieciDoUsuniecia(klucze, NAZWA).map((k) => caches.delete(k))))
  );
});

self.addEventListener("fetch", (event) => {
  const wybor = strategia({
    metoda: event.request.method,
    adres: event.request.url,
    zakres: self.registration.scope,
    pliki: PLIKI,
  });
  if (wybor.zrodlo !== "pamiec") return;
  event.respondWith(
    caches
      .open(NAZWA)
      .then((cache) => cache.match(adresPliku(wybor.plik)))
      .then((odpowiedz) => odpowiedz || fetch(event.request))
  );
});
