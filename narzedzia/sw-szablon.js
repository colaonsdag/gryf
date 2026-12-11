// Część sw.js z obsługą zdarzeń. Składana z sw-rdzen.js przez narzedzia/publikuj.mjs.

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
