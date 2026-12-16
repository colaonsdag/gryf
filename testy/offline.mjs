// Test pracy bez internetu i aktualizacji (service worker), na adresie z podfolderem jak na GitHub Pages: http://127.0.0.2/gryf/
// (adresy 127.x przeglądarka uznaje za bezpieczne, a aplikacja wyłącza service workera tylko na 127.0.0.1 i localhost).
// Na macOS adres 127.0.0.2 trzeba najpierw włączyć: sudo ifconfig lo0 alias 127.0.0.2.
// Uruchom: npm run offline (z GRYF_STARY_TELEFON=1 także na udawanym starszym telefonie).
// Zwykły test przeglądarkowy wyłącza service workera; ten sprawdza go naprawdę.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { czyStaryTelefon, staryTelefonWKazdymKontekscie } from "./stary-telefon.js";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const KORZEN = join(dirname(fileURLToPath(import.meta.url)), "..");
const TYPY = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".webmanifest": "application/manifest+json",
  ".png": "image/png",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
};
const TELEFON = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };

let serwer;
let przegladarka;
let adres;
let podmianaSw = null; // inna treść sw.js: udawana nowa wersja na serwerze

test.before(async () => {
  serwer = createServer(async (zad, odp) => {
    const sciezka = decodeURIComponent(new URL(zad.url, "http://x").pathname);
    if (!sciezka.startsWith("/gryf/")) return odp.writeHead(404).end();
    const wzgledna = sciezka.slice("/gryf/".length) || "index.html";
    const plik = join(KORZEN, wzgledna);
    if (!plik.startsWith(KORZEN)) return odp.writeHead(403).end();
    try {
      let tresc = await readFile(plik);
      if (wzgledna === "sw.js" && podmianaSw) tresc = Buffer.from(podmianaSw(tresc.toString()));
      odp.writeHead(200, { "content-type": TYPY[extname(plik)] || "application/octet-stream", "cache-control": "max-age=600" }).end(tresc);
    } catch {
      odp.writeHead(404).end();
    }
  });
  await new Promise((r) => serwer.listen(0, "127.0.0.2", r));
  adres = `http://127.0.0.2:${serwer.address().port}/gryf/`;
  przegladarka = await chromium.launch();
  if (czyStaryTelefon()) staryTelefonWKazdymKontekscie(przegladarka);
});

test.after(async () => {
  await przegladarka?.close();
  serwer?.close();
});

async function nowaKarta() {
  const kontekst = await przegladarka.newContext({ ...TELEFON, serviceWorkers: "allow" });
  const strona = await kontekst.newPage();
  const bledy = [];
  strona.on("pageerror", (e) => bledy.push(`wyjątek: ${e.message}`));
  strona.on("console", (m) => {
    if (m.type() === "error" && !/Failed to load resource|ERR_INTERNET_DISCONNECTED/.test(m.text())) bledy.push(`konsola: ${m.text()}`);
  });
  return { kontekst, strona, bledy };
}

async function poczekajNaSw(strona) {
  await strona.waitForFunction(() => navigator.serviceWorker && navigator.serviceWorker.controller, null, { timeout: 30000 }).catch(async () => {
    await strona.evaluate(() => navigator.serviceWorker.ready);
    await strona.reload();
    await strona.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 30000 });
  });
}

async function zamknijPowitanie(strona) {
  const okno = strona.locator("dialog[open]");
  await okno.waitFor();
  await strona.fill("#imie-nowe", "Ola");
  await okno.locator("button.glowny").click();
  await okno.waitFor({ state: "detached" }).catch(() => {});
}

test("bez internetu: po pierwszej wizycie aplikacja otwiera się i działa offline, łącznie z quizem i Akademią", async () => {
  podmianaSw = null;
  const { kontekst, strona, bledy } = await nowaKarta();
  await strona.goto(adres);
  await zamknijPowitanie(strona);
  await poczekajNaSw(strona);
  const liczbaPlikow = await strona.evaluate(async () => {
    const nazwy = await caches.keys();
    const c = await caches.open(nazwy.find((n) => n.startsWith("gryf-")));
    return (await c.keys()).length;
  });
  assert.ok(liczbaPlikow >= 70, `w pamięci telefonu tylko ${liczbaPlikow} plików`);

  await kontekst.setOffline(true);
  await strona.reload();
  await strona.locator("#ekran-start:not([hidden])").waitFor();
  for (const [zakladka, ekran] of [["#akademia", "#ekran-akademia"], ["#cwicz", "#ekran-cwicz"], ["#stroik", "#ekran-stroik"], ["#metronom", "#ekran-metronom"], ["#postepy", "#ekran-postepy"], ["#start", "#ekran-start"]]) {
    await strona.goto(adres + zakladka);
    await strona.locator(`${ekran}:not([hidden])`).waitFor();
  }
  await strona.goto(`${adres}#cwicz/quiz/nazwa/latwy`);
  await strona.locator(".odpowiedz").first().waitFor();
  await strona.locator(".odpowiedz").first().click();
  await strona.locator(".informacja button.glowny").waitFor();
  // Nowa karta bez internetu, wejście prosto pod adres podstrony.
  const druga = await kontekst.newPage();
  await druga.goto(`${adres}#akademia`);
  await druga.locator(".nawigacja").waitFor();
  assert.deepEqual(bledy, []);
  await kontekst.close();
});

test("aktualizacja: nowa wersja na serwerze zastępuje starą pamięć, a stara nie zostaje", async () => {
  podmianaSw = null;
  const { kontekst, strona, bledy } = await nowaKarta();
  await strona.goto(adres);
  await zamknijPowitanie(strona);
  await poczekajNaSw(strona);
  const przed = await strona.evaluate(() => caches.keys());
  podmianaSw = (t) => t.replace(/const SKROT = "([0-9a-f]+)";/, 'const SKROT = "00000000aaaaaaaa";');
  await strona.evaluate(() => navigator.serviceWorker.getRegistration().then((r) => r.update()));
  await strona.waitForFunction(async () => (await caches.keys()).includes("gryf-00000000aaaaaaaa"), null, { timeout: 30000 });
  // Nowy worker przejmuje stronę dopiero po zamknięciu wszystkich kart, jak na telefonie.
  await strona.close();
  const nowa = await kontekst.newPage();
  await nowa.goto(adres);
  await nowa.waitForFunction(async () => {
    const k = await caches.keys();
    return k.length === 1 && k[0] === "gryf-00000000aaaaaaaa";
  }, null, { timeout: 30000 });
  assert.equal(przed.length, 1);
  assert.notEqual(przed[0], "gryf-00000000aaaaaaaa", "przed aktualizacją była inna wersja");
  await nowa.locator("#ekran-start:not([hidden])").waitFor();
  assert.deepEqual(bledy, []);
  podmianaSw = null;
  await kontekst.close();
});
