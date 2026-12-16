// Test całej aplikacji w prawdziwej przeglądarce (Playwright + Chromium).
// Uruchom: npm run przegladarka. Nie wchodzi do `npm test`, bo potrzebuje przeglądarki.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile, mkdtemp, writeFile } from "node:fs/promises";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";

import { zapiszWav } from "../narzedzia/wav.mjs";
import { ROZDZIALY } from "../akademia/index.js";
import { szarpniecie, cisza, sklej } from "./sygnaly.js";
import { czyStaryTelefon, staryTelefonWKazdymKontekscie } from "./stary-telefon.js";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const KORZEN = join(dirname(fileURLToPath(import.meta.url)), "..");
const TYPY = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".webmanifest": "application/manifest+json",
  ".png": "image/png",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
};
const TELEFON = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
const KOMPUTER = { viewport: { width: 1280, height: 860 } };

let serwer;
let adres;
let przegladarka;
let zMikrofonem; // Chromium z fałszywym mikrofonem grającym syntetyczną gitarę

test.before(async () => {
  serwer = createServer(async (zad, odp) => {
    const sciezka = decodeURIComponent(new URL(zad.url, "http://x").pathname);
    const plik = join(KORZEN, sciezka === "/" ? "index.html" : sciezka);
    if (!plik.startsWith(KORZEN)) return odp.writeHead(403).end();
    try {
      const tresc = await readFile(plik);
      odp.writeHead(200, { "content-type": TYPY[extname(plik)] || "application/octet-stream" }).end(tresc);
    } catch {
      odp.writeHead(404).end();
    }
  });
  await new Promise((r) => serwer.listen(0, "127.0.0.1", r));
  adres = `http://127.0.0.1:${serwer.address().port}/`;
  przegladarka = await chromium.launch();
  const katalog = await mkdtemp(join(tmpdir(), "gryf-mikrofon-"));
  const wavE = join(katalog, "e-h-g.wav");
  zapiszWav(wavE, sklej(cisza(0.3), szarpniecie(64, { sekundy: 1 }), szarpniecie(59, { sekundy: 1 }), szarpniecie(55, { sekundy: 1 }), cisza(0.4)), 44100);
  zMikrofonem = await chromium.launch({
    args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", `--use-file-for-fake-audio-capture=${wavE}`],
  });
  if (czyStaryTelefon()) {
    staryTelefonWKazdymKontekscie(przegladarka);
    staryTelefonWKazdymKontekscie(zMikrofonem);
  }
});

test.after(async () => {
  await przegladarka?.close();
  await zMikrofonem?.close();
  serwer?.close();
});

// Nowa karta z licznikiem błędów: konsola, wyjątki strony i naruszenia CSP.
async function nowaKarta(urzadzenie, { przedStartem } = {}) {
  const kontekst = await przegladarka.newContext({ ...urzadzenie, serviceWorkers: "block", acceptDownloads: true });
  const strona = await kontekst.newPage();
  const bledy = [];
  strona.on("console", (m) => {
    if (m.type() === "error") bledy.push(`konsola: ${m.text()}`);
  });
  strona.on("pageerror", (e) => bledy.push(`wyjątek: ${e.message}`));
  await strona.addInitScript(() => {
    document.addEventListener("securitypolicyviolation", (e) => console.error(`CSP: ${e.violatedDirective} ${e.blockedURI}`));
  });
  if (przedStartem) await strona.addInitScript(przedStartem);
  return { kontekst, strona, bledy };
}

const dokument = (strona) => strona.evaluate(() => JSON.parse(localStorage.getItem("gryf.dane")));
const aktywny = (d) => d.profile[d.aktywny];

async function przywitaj(strona, imie) {
  const okno = strona.locator("dialog[open]");
  await okno.waitFor();
  assert.match(await okno.textContent(), /Jestem Gryfek/);
  await strona.fill("#imie-nowe", imie);
  await okno.locator("button.glowny").click();
  await okno.waitFor({ state: "detached" }).catch(() => okno.waitFor({ state: "hidden" }));
}

// Poprawna odpowiedź w quizie „nazwa” na poziomie łatwym, odczytana z opisu kropki na gryfie.
const PUSTE_STRUNY = { 1: 64, 2: 59, 3: 55, 4: 50, 5: 45, 6: 40 };
const NAZWY = { 0: "c", 2: "d", 4: "e", 5: "f", 7: "g", 9: "a", 11: "h" };
async function poprawnaNazwa(strona) {
  const opis = await strona.locator("g:has(> .kropka-neutralna)").getAttribute("aria-label");
  const [, struna, prog] = opis.match(/struna (\d), próg (\d+)/);
  return NAZWY[(PUSTE_STRUNY[struna] + Number(prog)) % 12];
}

// Gra całą rundę: odpowiada kolejnymi przyciskami, za trzecim razem podwójnym kliknięciem.
// Z { bezBledow: true } (tylko „nazwa” łatwy) zawsze wybiera dobrą odpowiedź.
async function zagrajRunde(strona, rodzaj = "nazwa", trudnosc = "latwy", { bezBledow = false } = {}) {
  await strona.goto(`${adres}#cwicz/quiz/${rodzaj}/${trudnosc}`);
  await strona.locator(".odpowiedz").first().waitFor();
  assert.equal(await strona.evaluate(() => document.body.classList.contains("w-rundzie")), true, "runda zajmuje cały ekran");
  let toastyWRundzie = 0;
  for (let i = 0; i < 10; i++) {
    const przyciski = strona.locator(".odpowiedz:not([disabled])");
    await przyciski.first().waitFor();
    const n = await przyciski.count();
    if (bezBledow) await przyciski.getByText(await poprawnaNazwa(strona), { exact: true }).click();
    else if (i % 3 === 2) await przyciski.nth(i % n).dblclick();
    else await przyciski.nth(i % n).click();
    toastyWRundzie += await strona.locator(".toast").count();
    await strona.locator(".informacja button.glowny").click();
  }
  await strona.getByText(/\d+\/10/).first().waitFor();
  return { toastyWRundzie };
}

test("pierwsze uruchomienie, runda na telefonie i punkty na Start oraz w Postępach", async () => {
  const { kontekst, strona, bledy } = await nowaKarta(TELEFON);
  await strona.goto(adres);
  await przywitaj(strona, "Ola");
  assert.equal(aktywny(await dokument(strona)).imie, "Ola");

  const { toastyWRundzie } = await zagrajRunde(strona);
  assert.equal(toastyWRundzie, 0, "nagrody nie zasłaniają pytań w trakcie rundy");
  const p = aktywny(await dokument(strona));
  assert.equal(p.dni[Object.keys(p.dni)[0]].odpowiedzi, 10, "podwójne kliknięcie liczy się raz");
  const dobre = p.dni[Object.keys(p.dni)[0]].dobre;
  assert.ok(p.punkty >= dobre * 12, "punkty za dobre odpowiedzi i premia rosnąca z wynikiem");
  assert.ok(p.rekordy["nazwa.latwy"], "rekord zapisany pod poziomem łatwym");

  await strona.getByRole("button", { name: "Gotowe" }).click();
  await strona.goto(`${adres}#start`);
  assert.equal(await strona.evaluate(() => document.body.classList.contains("w-rundzie")), false, "po rundzie wraca nawigacja");
  assert.match(await strona.locator("#pasek-chipy .chip-punkty").textContent(), new RegExp(`\\b${p.punkty}\\b`));

  await strona.goto(`${adres}#postepy`);
  await strona.getByRole("heading", { name: "Postępy: Ola" }).waitFor();
  assert.match(await strona.locator("#tresc").innerText(), new RegExp(`\\b${p.punkty}\\b`));

  assert.deepEqual(bledy, []);
  await kontekst.close();
});

test("nagrody zdobyte w trakcie rundy pokazują się dopiero po niej", async () => {
  const { kontekst, strona, bledy } = await nowaKarta(TELEFON);
  await strona.goto(adres);
  await przywitaj(strona, "Tymek");
  // Wczoraj był drugi dzień serii, więc pierwsza odpowiedź dziś daje serię 3 dni i odznakę.
  await strona.evaluate(() => {
    const d = JSON.parse(localStorage.getItem("gryf.dane"));
    const wczoraj = new Date(Date.now() - 864e5);
    const klucz = `${wczoraj.getFullYear()}-${String(wczoraj.getMonth() + 1).padStart(2, "0")}-${String(wczoraj.getDate()).padStart(2, "0")}`;
    Object.assign(d.profile[d.aktywny].seria, { dlugosc: 2, najdluzsza: 2, ostatniDzien: klucz });
    localStorage.setItem("gryf.dane", JSON.stringify(d));
  });
  await strona.reload();
  const { toastyWRundzie } = await zagrajRunde(strona, "nazwa", "latwy", { bezBledow: true });
  await strona.getByText("Bez jednego błędu!").waitFor();
  assert.equal(aktywny(await dokument(strona)).seria.dlugosc, 3);
  assert.equal(toastyWRundzie, 0, "nagrody nie zasłaniają pytań");
  await strona.locator(".toast", { hasText: "Seria: 3 dni z rzędu" }).waitFor({ timeout: 2000 });
  await strona.locator(".toast", { hasText: "Trzy dni z rzędu" }).waitFor({ timeout: 2000 });
  assert.deepEqual(bledy, []);
  await kontekst.close();
});

test("powitanie tylko przy pierwszym uruchomieniu, także bez imienia", async () => {
  const { kontekst, strona, bledy } = await nowaKarta(TELEFON);
  await strona.goto(adres);
  const okno = strona.locator("dialog[open]");
  await okno.waitFor();
  await okno.locator("button.glowny").click();
  await strona.reload();
  await strona.locator("#pasek-chipy .chip-punkty").waitFor();
  await strona.waitForTimeout(300);
  assert.equal(await strona.locator("dialog[open]").count(), 0);
  assert.deepEqual(bledy, []);
  await kontekst.close();
});

test("Start działa, gdy nie udało się pobrać danych o dźwiękach", async () => {
  const { kontekst, strona, bledy } = await nowaKarta(TELEFON);
  await strona.route("**/dzwieki.json", (r) => r.fulfill({ status: 404, body: "" }));
  await strona.goto(adres);
  await przywitaj(strona, "Ola");
  await strona.locator("#ekran-start .pasek-dnia").waitFor();
  assert.deepEqual(bledy.filter((b) => !/404|Failed to load resource/.test(b)), []);
  await kontekst.close();
});

test("dawne wyniki quizów są widoczne jako rekordy", async () => {
  const { kontekst, strona, bledy } = await nowaKarta(KOMPUTER, {
    przedStartem: () => {
      if (!localStorage.getItem("gryf.dane")) localStorage.setItem("gryf.wyniki", JSON.stringify({ "nutka.4.10": { wynik: 9, czas: 30 } }));
    },
  });
  await strona.goto(adres);
  await przywitaj(strona, "Kuba");
  const d = await dokument(strona);
  assert.deepEqual(aktywny(d).rekordy["nutka.trudny"], { wynik: 9, czas: 30, punkty: 0 });
  // Ćwicz pokazuje rekord przy wybranym poziomie.
  await strona.goto(`${adres}#cwicz`);
  await strona.getByRole("button", { name: /trudniejszy/i }).first().click();
  await strona.getByText("Rekord: 9 z 10, 30 s").first().waitFor();
  // Postępy pokazują rekordy wszystkich poziomów (zakładka Rekordy).
  await strona.goto(`${adres}#postepy/rekordy`);
  await strona.locator(".rekord-poziomu.jest:visible", { hasText: "9/10" }).first().waitFor();
  assert.deepEqual(bledy, []);
  await kontekst.close();
});

test("runda na komputerze, kopia do pliku i wczytanie jej z powrotem", async () => {
  const { kontekst, strona, bledy } = await nowaKarta(KOMPUTER);
  await strona.goto(adres);
  await przywitaj(strona, "Ala");
  await zagrajRunde(strona, "nutka", "sredni");
  const przed = aktywny(await dokument(strona));
  assert.ok(przed.rekordy["nutka.sredni"]);

  await strona.goto(`${adres}#postepy/profil`);
  await strona.getByRole("tab", { name: "Kopia" }).click();
  const [pobranie] = await Promise.all([strona.waitForEvent("download"), strona.getByRole("button", { name: "Zapisz kopię" }).click()]);
  const katalog = await mkdtemp(join(tmpdir(), "gryf-"));
  const plik = join(katalog, pobranie.suggestedFilename());
  await pobranie.saveAs(plik);
  assert.match(pobranie.suggestedFilename(), /^gryf-kopia-ala-\d{4}-\d{2}-\d{2}\.json$/);

  // Wyzeruj punkty, potem wczytaj kopię.
  await strona.evaluate(() => {
    const d = JSON.parse(localStorage.getItem("gryf.dane"));
    d.profile[d.aktywny].punkty = 0;
    localStorage.setItem("gryf.dane", JSON.stringify(d));
  });
  await strona.reload();
  await strona.locator("#pasek-chipy .chip-punkty").filter({ hasText: /\b0\b/ }).waitFor();
  await strona.locator('input[type="file"]').setInputFiles(plik);
  await strona.locator("dialog[open]").getByRole("button", { name: "Wczytaj" }).click();
  await strona.getByText("Kopia wczytana").waitFor();
  assert.equal(aktywny(await dokument(strona)).punkty, przed.punkty);

  // Zły plik: komunikat, postępy bez zmian.
  const zly = join(katalog, "zly.json");
  await writeFile(zly, "to nie jest kopia");
  await strona.locator('input[type="file"]').setInputFiles(zly);
  await strona.locator("dialog[open]").getByRole("button", { name: "Wczytaj" }).click();
  await strona.getByText("Nie wczytano kopii").waitFor();
  assert.equal(aktywny(await dokument(strona)).punkty, przed.punkty);

  assert.deepEqual(bledy, []);
  await kontekst.close();
});

// W aplikacji na Androida WebView nie pobiera plików z linków, więc kopię zapisuje wtyczka GryfPliki.
test("aplikacja na Androida: „Zapisz kopię” oddaje plik wtyczce, a anulowany zapis nie udaje sukcesu", async () => {
  const { kontekst, strona, bledy } = await nowaKarta(TELEFON, {
    przedStartem: () => {
      window.__zapisy = [];
      window.__anuluj = false;
      window.Capacitor = {
        Plugins: {
          GryfPliki: {
            zapisz: (opcje) => (window.__anuluj ? Promise.reject(new Error("Zapis anulowany")) : (window.__zapisy.push(opcje), Promise.resolve())),
          },
        },
      };
    },
  });
  let pobrania = 0;
  strona.on("download", () => pobrania++);
  await strona.goto(adres);
  await przywitaj(strona, "Ola");
  await strona.goto(`${adres}#postepy/profil`);
  await strona.getByRole("tab", { name: "Kopia" }).click();
  await strona.getByRole("button", { name: "Zapisz kopię" }).click();
  await strona.getByText("Kopia zapisana").waitFor();
  const zapisy = await strona.evaluate(() => window.__zapisy);
  assert.equal(zapisy.length, 1);
  assert.match(zapisy[0].nazwa, /^gryf-kopia-ola-\d{4}-\d{2}-\d{2}\.json$/);
  assert.equal(JSON.parse(zapisy[0].tekst).profil.imie, "Ola", "w pliku są dane profilu");
  assert.equal(pobrania, 0, "bez pobierania przez link");

  await strona.locator(".toast").first().waitFor({ state: "detached" });
  await strona.evaluate(() => (window.__anuluj = true));
  await strona.getByRole("button", { name: "Zapisz kopię" }).click();
  await strona.waitForTimeout(500);
  assert.equal(await strona.getByText("Kopia zapisana").count(), 0, "anulowanie nie pokazuje „Kopia zapisana”");
  assert.deepEqual(bledy, []);
  await kontekst.close();
});

test("motyw Scena zmienia wygląd i zostaje po odświeżeniu", async () => {
  const { kontekst, strona, bledy } = await nowaKarta(TELEFON);
  await strona.goto(adres);
  await przywitaj(strona, "Zosia");
  await strona.goto(`${adres}#postepy/profil`);
  await strona.getByRole("tab", { name: "Ustawienia" }).click();
  await strona.getByRole("group", { name: "Wygląd" }).getByRole("button", { name: "Scena" }).click();
  const tlo = () => strona.evaluate(() => getComputedStyle(document.body).backgroundColor);
  const ciemne = (kolor) => {
    const [r, g, b] = kolor.match(/\d+/g).map(Number);
    return r + g + b < 200;
  };
  assert.ok(ciemne(await tlo()), "Scena ma ciemne tło");
  await strona.reload();
  await strona.locator("#pasek-chipy .chip-punkty").waitFor();
  assert.ok(ciemne(await tlo()), "Scena zostaje po odświeżeniu");
  assert.deepEqual(bledy, []);
  await kontekst.close();
});

test("bez zapisu w przeglądarce aplikacja działa i uprzedza ucznia", async () => {
  const { kontekst, strona, bledy } = await nowaKarta(TELEFON, {
    przedStartem: () => {
      Object.defineProperty(window, "localStorage", {
        get() {
          throw new DOMException("zablokowane", "SecurityError");
        },
      });
    },
  });
  await strona.goto(adres);
  await przywitaj(strona, "Iga");
  await strona.locator(".ostrzezenie").waitFor();
  assert.match(await strona.locator(".ostrzezenie").textContent(), /nie zapisze postępów/);
  await strona.goto(`${adres}#postepy/profil`);
  await strona.getByRole("tab", { name: "Kopia" }).click();
  await strona.locator("#tresc .ostrzezenie:visible", { hasText: "Zapisz kopię do pliku" }).waitFor();
  await zagrajRunde(strona);
  await strona.goto(`${adres}#start`);
  assert.notEqual((await strona.locator("#pasek-chipy .chip-punkty").textContent()).trim(), "0");
  assert.deepEqual(bledy, []);
  await kontekst.close();
});

test("mikrofon: słyszy syntetyczną gitarę i wyłącza się przy zmianie ekranu", async () => {
  const kontekst = await zMikrofonem.newContext({ ...KOMPUTER, serviceWorkers: "block", permissions: ["microphone"] });
  const strona = await kontekst.newPage();
  const bledy = [];
  strona.on("pageerror", (e) => bledy.push(e.message));
  await strona.goto(adres);
  await przywitaj(strona, "Ola");
  const wynik = await strona.evaluate(async () => {
    const m = await import("/mikrofon.js");
    const w = await m.wlacz();
    const hz = [];
    const koniec = m.sluchaj((p) => p.hz && hz.push(Math.round(p.hz)));
    await new Promise((r) => setTimeout(r, 4000));
    koniec();
    return { w, hz, znacznik: document.documentElement.dataset.mikrofon };
  });
  assert.deepEqual(wynik.w, { ok: true });
  assert.equal(wynik.znacznik, "wlaczony");
  for (const cel of [330, 247, 196]) assert.ok(wynik.hz.some((h) => Math.abs(h - cel) <= 2), `słychać ${cel} Hz`);
  await strona.goto(`${adres}#postepy`);
  assert.equal(await strona.evaluate(async () => (await import("/mikrofon.js")).aktywny()), false);
  assert.equal(await strona.evaluate(() => document.documentElement.dataset.mikrofon), "wylaczony");
  assert.deepEqual(bledy, []);
  await kontekst.close();
});

test("mikrofon: brak zgody daje czytelny komunikat", async () => {
  const kontekst = await przegladarka.newContext({ ...KOMPUTER, serviceWorkers: "block" });
  const strona = await kontekst.newPage();
  await strona.goto(adres);
  await przywitaj(strona, "Ola");
  const w = await strona.evaluate(async () => (await import("/mikrofon.js")).wlacz());
  assert.equal(w.ok, false);
  assert.match(w.komunikat, /mikrofon/i);
  assert.equal(await strona.evaluate(async () => (await import("/mikrofon.js")).aktywny()), false);
  await kontekst.close();
});

test("Zagraj nutę: cała runda z mikrofonem grającym gamę, punkty i rekord zapisane, mikrofon wyłączony", async () => {
  const katalog = await mkdtemp(join(tmpdir(), "gryf-gama-"));
  const wav = join(katalog, "gama.wav");
  zapiszWav(wav, sklej(cisza(0.2), ...[48, 50, 52, 53, 55, 57, 59].map((m) => szarpniecie(m, { sekundy: 0.6 })), cisza(0.2)), 44100);
  const b = await chromium.launch({ args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", `--use-file-for-fake-audio-capture=${wav}`] });
  if (czyStaryTelefon()) staryTelefonWKazdymKontekscie(b);
  const kontekst = await b.newContext({ ...TELEFON, serviceWorkers: "block", permissions: ["microphone"] });
  const strona = await kontekst.newPage();
  const bledy = [];
  strona.on("pageerror", (e) => bledy.push(e.message));
  strona.on("console", (m) => m.type() === "error" && bledy.push(m.text()));
  await strona.goto(adres);
  await przywitaj(strona, "Ola");
  await strona.goto(`${adres}#cwicz/gitara`);
  await strona.getByRole("link", { name: /Zagraj nutę/ }).click();
  await strona.getByRole("button", { name: /Włącz mikrofon/ }).click();
  await strona.locator(".sluchanie").waitFor();
  assert.equal(await strona.evaluate(() => document.body.classList.contains("w-rundzie")), true);
  await strona.locator("#graj-koniec").waitFor({ timeout: 120000 });
  const p = aktywny(await dokument(strona));
  assert.equal(p.dni[Object.keys(p.dni)[0]].odpowiedzi, 10, "każde zadanie zgłoszone raz");
  assert.ok(p.rekordy["graj.latwy"]);
  assert.equal(await strona.evaluate(() => document.documentElement.dataset.mikrofon), "wylaczony");
  assert.equal(await strona.locator("text=null").count(), 0);
  await strona.getByRole("button", { name: "Gotowe" }).click();
  await strona.locator("#ekran-cwicz .siatka-wyboru").first().waitFor();
  assert.equal(await strona.evaluate(() => location.hash), "#cwicz/gitara", "powrót do zakładki Z gitarą");
  assert.equal(await strona.evaluate(() => document.body.classList.contains("w-rundzie")), false);
  assert.deepEqual(bledy, []);
  await b.close();
});

async function zMikrofonemGrajacym(probki) {
  const katalog = await mkdtemp(join(tmpdir(), "gryf-wav-"));
  const wav = join(katalog, "mikrofon.wav");
  zapiszWav(wav, probki, 44100);
  const b = await chromium.launch({ args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", `--use-file-for-fake-audio-capture=${wav}`] });
  if (czyStaryTelefon()) staryTelefonWKazdymKontekscie(b);
  const kontekst = await b.newContext({ ...TELEFON, serviceWorkers: "block", permissions: ["microphone"] });
  const strona = await kontekst.newPage();
  const bledy = [];
  strona.on("pageerror", (e) => bledy.push(e.message));
  strona.on("console", (m) => m.type() === "error" && bledy.push(m.text()));
  return { b, strona, bledy };
}

test("Ścieżka: „Wlazł kotek” zagrany z mikrofonu, 18/18, także powtarzane nuty", async () => {
  const nuty = [55, 52, 52, 53, 50, 50, 48, 52, 55, 55, 52, 52, 53, 50, 50, 48, 52, 48];
  const { b, strona, bledy } = await zMikrofonemGrajacym(sklej(cisza(1.5), ...nuty.map((m) => szarpniecie(m, { sekundy: 0.7 })), cisza(3)));
  await strona.goto(adres);
  await przywitaj(strona, "Ola");
  await strona.goto(`${adres}#cwicz/sciezka`);
  await strona.locator('a[href="#cwicz/sciezka/kotek"]').click();
  await strona.getByRole("button", { name: /Włącz mikrofon/ }).click();
  await strona.locator("#sciezka-koniec").waitFor({ timeout: 60000 });
  assert.match(await strona.locator(".wynik-duzy").textContent(), /18\/18/);
  const p = aktywny(await dokument(strona));
  assert.deepEqual(p.rekordy["sciezka.kotek"].wynik, 18);
  assert.equal(p.dni[Object.keys(p.dni)[0]].odpowiedzi, 18);
  assert.equal(await strona.evaluate(() => document.documentElement.dataset.mikrofon), "wylaczony");
  assert.deepEqual(bledy, []);
  await b.close();
});

test("Echo: aplikacja gra, mikrofon słucha, zadanie się kończy; zamknięcie wyłącza mikrofon", async () => {
  const { b, strona, bledy } = await zMikrofonemGrajacym(sklej(cisza(0.2), ...[48, 50, 52, 53, 55, 57, 59, 60, 62, 64].map((m) => szarpniecie(m, { sekundy: 0.6 })), cisza(0.2)));
  await strona.goto(adres);
  await przywitaj(strona, "Ola");
  await strona.goto(`${adres}#cwicz/gitara`);
  await strona.getByRole("link", { name: /^Echo/ }).click();
  await strona.getByRole("button", { name: /Włącz mikrofon/ }).click();
  await strona.locator(".kropki-rundy span.dobrze, .kropki-rundy span.zle").first().waitFor({ timeout: 40000 });
  await strona.getByRole("button", { name: "Zakończ ćwiczenie" }).click();
  await strona.locator("#ekran-cwicz .siatka-wyboru").first().waitFor();
  assert.equal(await strona.evaluate(() => location.hash), "#cwicz/gitara", "powrót do zakładki Z gitarą");
  assert.equal(await strona.evaluate(() => document.documentElement.dataset.mikrofon), "wylaczony");
  assert.equal(await strona.evaluate(() => document.body.classList.contains("w-rundzie")), false);
  assert.ok(aktywny(await dokument(strona)).dni[Object.keys(aktywny(await dokument(strona)).dni)[0]].odpowiedzi >= 1);
  assert.deepEqual(bledy, []);
  await b.close();
});

// ——— Akademia ———

const pytaniaRozdzialu = (r) => [...r.boss.pula, ...r.lekcje.flatMap((l) => l.kroki.flatMap((k) => (k.typ === "sprobuj" ? [k.pytanie] : k.typ === "test" ? k.pytania : [])))];

// Odpowiada dobrze na pytanie Akademii rozpoznane po treści (rozdział 1: struny, progi i pytania z wyborem).
async function odpowiedzDobrze(strona, kontener, pytania) {
  const tekst = (await strona.locator(`${kontener} .quiz-pytanie h2`).innerText()).trim();
  const p = pytania.find((x) => x.tekst === tekst);
  assert.ok(p, `nieznane pytanie: ${tekst}`);
  if (p.typ === "wybor") return strona.locator(`${kontener} .odpowiedz-wybor`).getByText(p.opcje[p.dobra], { exact: true }).click();
  const [struna, prog] = p.typ === "struna" ? [p.numer, 1] : [p.struna ?? 1, p.prog];
  await strona.locator(`${kontener} .gryf rect.pole[data-struna="${struna}"][data-prog="${prog}"]`).click();
}

test("Akademia: pierwsza lekcja od początku do końca, punkty, odznaczenie i następna lekcja na Start", async () => {
  const { kontekst, strona, bledy } = await nowaKarta(TELEFON);
  await strona.goto(`${adres}#akademia`);
  await przywitaj(strona, "Ola");
  // Rozdział 2 jest zamknięty: adres lekcji prowadzi z powrotem do spisu.
  assert.equal(await strona.locator('.kafel-rozdzialu[data-rozdzial="r2"].zamkniety').count(), 1);
  await strona.goto(`${adres}#akademia/r2/r2-l1`);
  await strona.waitForFunction(() => location.hash === "#akademia");

  await strona.locator(".panel-dalej").getByRole("link", { name: "Zacznij" }).click();
  await strona.locator(".lekcja-gora").waitFor();
  assert.equal(await strona.evaluate(() => document.body.classList.contains("w-rundzie")), true, "lekcja zajmuje cały ekran");
  const pytania = pytaniaRozdzialu(ROZDZIALY[0]);
  for (let i = 0; i < 30 && !(await strona.locator("#lekcja-koniec").count()); i++) {
    const dalej = strona.locator(".przycisk-dalej");
    if (await dalej.isDisabled()) {
      await odpowiedzDobrze(strona, ".lekcja-tresc", pytania);
      await strona.locator(".lekcja-tresc .informacja.dobrze").waitFor();
    }
    await dalej.click();
  }
  await strona.locator("#lekcja-koniec").waitFor();
  assert.match(await strona.locator(".podsumowanie").innerText(), /5\/5/);
  const p = aktywny(await dokument(strona));
  assert.ok(p.akademia.lekcje["r1-l1"], "lekcja zapisana jako zrobiona");
  assert.ok(p.punkty >= 50, `premia za lekcję i punkty za odpowiedzi: ${p.punkty}`);
  await strona.getByRole("link", { name: "Dalej: Siodełko i progi" }).waitFor();

  await strona.locator(".podsumowanie").getByRole("link", { name: "Rozdział 1", exact: true }).click();
  await strona.locator('.lekcja-pozycja.zrobiona[href="#akademia/r1/r1-l1"]').waitFor();
  await strona.goto(`${adres}#start`);
  assert.match(await strona.locator("#ekran-start .panel-dalej").innerText(), /Siodełko i progi/);
  assert.deepEqual(bledy, []);
  await kontekst.close();
});

test("Akademia: Boss rozdziału 1 pokonany bez błędu daje 3 gwiazdki i otwiera rozdział 2", async () => {
  const { kontekst, strona, bledy } = await nowaKarta(KOMPUTER);
  await strona.goto(`${adres}#akademia/r1/boss`);
  await przywitaj(strona, "Ola");
  await strona.getByRole("button", { name: "Zaczynamy" }).click();
  const pytania = ROZDZIALY[0].boss.pula;
  for (let i = 0; i < 10; i++) {
    await strona.locator(".boss .quiz-pytanie h2").waitFor();
    await odpowiedzDobrze(strona, ".boss", pytania);
    await strona.locator(".boss .informacja.dobrze").waitFor();
    await strona.locator(".boss .informacja button.glowny").click();
  }
  await strona.locator("#boss-koniec").waitFor();
  assert.equal(await strona.locator(".podsumowanie .wynik-duzy").innerText(), "100%");
  assert.equal(await strona.locator(".podsumowanie .gwiazdki .pelna").count(), 3);
  assert.deepEqual(aktywny(await dokument(strona)).akademia.bossy.r1, { procent: 100, gwiazdki: 3 });
  assert.equal(await strona.evaluate(() => document.body.classList.contains("w-rundzie")), false);

  await strona.getByRole("link", { name: "Rozdział 2" }).click();
  await strona.locator(".lekcja-gora").waitFor();
  assert.match(await strona.locator(".karta-kroku h2").innerText(), /\S/);
  await strona.getByRole("button", { name: "Zakończ lekcję" }).click();
  await strona.waitForFunction(() => location.hash === "#akademia/r2");
  await strona.goto(`${adres}#akademia`);
  await strona.locator('.kafel-rozdzialu[data-rozdzial="r2"]:not(.zamkniety)').waitFor();
  assert.equal(await strona.locator('.kafel-rozdzialu[data-rozdzial="r3"].zamkniety').count(), 1);
  assert.deepEqual(bledy, []);
  await kontekst.close();
});

// ——— Gry na czas ———

test("Blitz: kończy się po 60 s, zła odpowiedź zabiera czas, wynik zapisany jako rekord", async () => {
  const { kontekst, strona, bledy } = await nowaKarta(TELEFON);
  await strona.clock.install();
  await strona.goto(adres);
  await przywitaj(strona, "Ola");
  await strona.goto(`${adres}#cwicz/blitz/latwy`);
  await strona.getByRole("button", { name: "Start" }).click();
  await strona.clock.runFor(2200); // odliczanie 3, 2, 1
  await strona.locator(".blitz .odpowiedz:not([disabled])").first().waitFor();
  assert.equal(await strona.evaluate(() => document.body.classList.contains("w-rundzie")), true);
  // Sześć odpowiedzi: na gryfie zawsze dobra, na pięciolinii pierwszy przycisk (bywa dobry albo zły).
  let bledne = 0;
  let uplynelo = 0;
  for (let i = 0; i < 6; i++) {
    await strona.locator(".blitz .odpowiedz:not([disabled])").first().waitFor();
    const naGryfie = (await strona.locator(".blitz [data-aktywny='tak']").getAttribute("class")).includes("gryf-ramka");
    if (naGryfie) await strona.locator(".blitz .odpowiedz").getByText(await poprawnaNazwa(strona), { exact: true }).click();
    else await strona.locator(".blitz .odpowiedz").first().click();
    if (await strona.locator(".blitz .odpowiedz.bledna").count()) bledne += 1;
    await strona.clock.runFor(1000);
    uplynelo += 1000;
  }
  const sekundy = Number(await strona.locator(".blitz-sekundy").innerText());
  const oczekiwane = Math.ceil((60000 - uplynelo - 2000 * bledne) / 1000);
  assert.ok(Math.abs(sekundy - oczekiwane) <= 1, `pozostało ${sekundy} s, oczekiwane około ${oczekiwane} s (błędy: ${bledne})`);
  await strona.clock.runFor(61000);
  await strona.locator("#blitz-koniec").waitFor();
  const r = aktywny(await dokument(strona)).rekordy["blitz.latwy"];
  assert.equal(r && r.wynik, 6 - bledne, `rekord Blitza: ${JSON.stringify(r)}`);
  assert.equal(await strona.evaluate(() => document.body.classList.contains("w-rundzie")), false);
  assert.deepEqual(bledy, []);
  await kontekst.close();
});

test("Pojedynek: 10 tur na zmianę, zwycięzca, gość nie trafia do profilu", async () => {
  const { kontekst, strona, bledy } = await nowaKarta(KOMPUTER);
  await strona.goto(adres);
  await przywitaj(strona, "Ola");
  await strona.goto(`${adres}#cwicz/pojedynek`);
  assert.equal(await strona.locator("#gracz-1").inputValue(), "Ola");
  await strona.fill("#gracz-2", "Kuba");
  await strona.getByRole("button", { name: "Do boju" }).click();
  const kolej = [];
  for (let i = 0; i < 10; i++) {
    kolej.push((await strona.locator("#kolej").innerText()).replace("Kolej: ", ""));
    await strona.getByRole("button", { name: "Gram" }).click();
    await strona.locator(".pojedynek .odpowiedz:not([disabled])").first().click();
    await strona.locator(".pojedynek .informacja.dobrze, .pojedynek .informacja.zle").waitFor();
    await strona.locator("#kolej, #pojedynek-koniec").first().waitFor();
  }
  assert.deepEqual(kolej, ["Ola", "Kuba", "Ola", "Kuba", "Ola", "Kuba", "Ola", "Kuba", "Ola", "Kuba"]);
  assert.match(await strona.locator("#pojedynek-koniec").innerText(), /^(Remis!|Wygrywa (Ola|Kuba)!)$/);
  const p = aktywny(await dokument(strona));
  const dzien = Object.values(p.dni)[0];
  assert.equal(dzien.odpowiedzi, 5, "do profilu trafia tylko 5 odpowiedzi gracza 1");
  assert.ok(!JSON.stringify(p).includes("Kuba"), "imię gościa nie jest zapisane");
  assert.deepEqual(bledy, []);
  await kontekst.close();
});

test("Nuty w locie: zła odpowiedź popycha nutę, dobra ją zbija, ucieczki zabierają życia i kończą grę z rekordem", async () => {
  const { kontekst, strona, bledy } = await nowaKarta(TELEFON);
  await strona.clock.install();
  // Stałe losowanie: ta sama kolejność nut przy każdym uruchomieniu.
  await strona.addInitScript(() => {
    let z = 20261211;
    Math.random = () => (z = (z * 1103515245 + 12345) % 2147483648) / 2147483648;
  });
  await strona.goto(adres);
  await przywitaj(strona, "Ola");
  await strona.goto(`${adres}#cwicz/lot/latwy`);
  await strona.getByRole("button", { name: "Start" }).click();
  await strona.locator(".lot .odpowiedz").first().waitFor();
  assert.equal(await strona.evaluate(() => document.body.classList.contains("w-rundzie")), true);
  await strona.clock.runFor(500);
  const wynik = () => strona.locator(".lot .licznik-quizu").innerText().then((t) => Number(t.trim()));
  const zycia = () => strona.locator(".lot-zycia .pelne").count();
  // Przyciski po kolei, aż któryś zbije nutę; złe nie zabierają życia.
  const przyciski = strona.locator(".lot .odpowiedz");
  const ile = await przyciski.count();
  for (let i = 0; i < 3 * ile && (await wynik()) === 0; i++) {
    await przyciski.nth(i % ile).click();
    await strona.clock.runFor(50);
  }
  assert.equal(await wynik(), 1, "jedna nuta zbita");
  assert.equal(await zycia(), 3, "złe odpowiedzi nie zabierają życia");
  // Bez odpowiedzi nuty dolatują do klucza: trzy ucieczki kończą grę.
  for (let i = 0; i < 60 && !(await strona.locator("#lot-koniec").count()); i++) await strona.clock.runFor(1000);
  await strona.locator("#lot-koniec").waitFor();
  const r = aktywny(await dokument(strona)).rekordy["lot.latwy"];
  assert.equal(r && r.wynik, 1, `rekord: ${JSON.stringify(r)}`);
  assert.equal(await strona.evaluate(() => document.body.classList.contains("w-rundzie")), false);
  assert.deepEqual(bledy, []);
  await kontekst.close();
});

test("Rytm: stukanie razem ze światłami metronomu, jedno pominięte uderzenie, wynik 15/16 zapisany", async () => {
  const { kontekst, strona, bledy } = await nowaKarta(TELEFON);
  await strona.clock.install();
  await strona.goto(adres);
  await przywitaj(strona, "Ola");
  await strona.goto(`${adres}#cwicz/rytm/sredni`);
  await strona.locator(".karta-trybu", { hasText: "Stukaj" }).click();
  // Uczeń stuka, gdy zapala się światło taktu (po wejściu); szóste uderzenie pomija.
  await strona.evaluate(() => {
    let ost = -1;
    let n = 0;
    new MutationObserver(() => {
      const sw = document.querySelector(".swiatla-taktu");
      if (!sw || sw.classList.contains("wstep")) return;
      const i = [...sw.children].findIndex((x) => x.classList.contains("teraz"));
      if (i < 0 || i === ost) return;
      ost = i;
      n += 1;
      if (n !== 6) document.querySelector(".pad-rytmu").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true }));
    }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ["class"] });
  });
  // Spacja w czasie wejścia nie liczy się jako uderzenie.
  await strona.clock.runFor(1500);
  await strona.keyboard.press("Space");
  for (let i = 0; i < 40 && !(await strona.locator("#rytm-koniec").count()); i++) await strona.clock.runFor(500);
  await strona.locator("#rytm-koniec").waitFor();
  const r = aktywny(await dokument(strona)).rekordy["rytm.stuk.sredni"];
  assert.equal(r && r.wynik, 15, `rekord: ${JSON.stringify(r)}`);
  assert.match(await strona.locator(".podsumowanie").innerText(), /94%/);
  // Rekord widać też w Postępach.
  await strona.goto(`${adres}#postepy/rekordy`);
  await strona.getByRole("tab", { name: "Gry i gitara" }).click();
  const gry = strona.locator(".panel", { has: strona.getByRole("heading", { name: "Rekordy gier" }) });
  assert.match(await gry.locator(".profil-wiersz", { hasText: "Stukaj w rytm" }).innerText(), /15\/16/);
  assert.deepEqual(bledy, []);
  await kontekst.close();
});

test("żaden ekran nie pokazuje „null” ani „undefined”", async () => {
  const { kontekst, strona, bledy } = await nowaKarta(KOMPUTER);
  await strona.goto(adres);
  await przywitaj(strona, "Ola");
  const adresy = ["", "#akademia", "#akademia/1/r1-l1", "#akademia/1/boss", "#cwicz", "#cwicz/blitz/latwy", "#cwicz/pojedynek", "#cwicz/lot/latwy", "#cwicz/rytm/latwy", "#cwicz/graj/latwy", "#narzedzia", "#postepy"];
  for (const h of adresy) {
    await strona.goto(`${adres}${h}`);
    await strona.waitForTimeout(150);
    const tekst = await strona.locator("main").innerText();
    assert.doesNotMatch(tekst, /\bnull\b|\bundefined\b|NaN/, `ekran ${h || "#start"}`);
  }
  // Ekrany w trakcie gry.
  for (const [h, start] of [["#cwicz/lot/latwy", "Start"], ["#cwicz/blitz/latwy", "Start"]]) {
    await strona.goto(`${adres}${h}`);
    await strona.getByRole("button", { name: start }).click();
    await strona.waitForTimeout(300);
    assert.doesNotMatch(await strona.locator("main").innerText(), /\bnull\b|\bundefined\b|NaN/, `gra ${h}`);
  }
  await strona.goto(`${adres}#cwicz/rytm/latwy`);
  await strona.locator(".karta-trybu", { hasText: "Stukaj" }).click();
  await strona.waitForTimeout(300);
  assert.doesNotMatch(await strona.locator("main").innerText(), /\bnull\b|\bundefined\b|NaN/, "gra rytm");
  assert.deepEqual(bledy, []);
  await kontekst.close();
});

// Liczy żywe ścieżki mikrofonu i zaplanowane, jeszcze niezagrane dźwięki (kliknięcia metronomu).
async function sledzDzwieki(strona) {
  await strona.addInitScript(() => {
    window.__sciezki = [];
    const md = navigator.mediaDevices;
    if (md && md.getUserMedia) {
      const gum = md.getUserMedia.bind(md);
      md.getUserMedia = async (...a) => {
        const s = await gum(...a);
        window.__sciezki.push(...s.getTracks());
        return s;
      };
    }
    window.__zrodla = new Set();
    const P = AudioBufferSourceNode.prototype;
    const start = P.start;
    const stop = P.stop;
    P.start = function (...a) {
      window.__zrodla.add(this);
      this.addEventListener("ended", () => window.__zrodla.delete(this));
      return start.apply(this, a);
    };
    P.stop = function (...a) {
      window.__zrodla.delete(this);
      return stop.apply(this, a);
    };
  });
}
const stanDzwiekow = (strona) =>
  strona.evaluate(() => ({ zyweSciezki: window.__sciezki.filter((t) => t.readyState === "live").length, zaplanowane: window.__zrodla.size, wRundzie: document.body.classList.contains("w-rundzie") }));
const schowajAplikacje = (strona) =>
  strona.evaluate(() => {
    Object.defineProperty(document, "hidden", { configurable: true, get: () => true });
    document.dispatchEvent(new Event("visibilitychange"));
  });

test("Rytm: podwójne stuknięcie „Graj na gitarze” i zamknięcie: mikrofon wyłączony, metronom cichy", async () => {
  const kontekst = await zMikrofonem.newContext({ ...TELEFON, serviceWorkers: "block", permissions: ["microphone"] });
  const strona = await kontekst.newPage();
  const bledy = [];
  strona.on("pageerror", (e) => bledy.push(e.message));
  await sledzDzwieki(strona);
  await strona.goto(adres);
  await przywitaj(strona, "Ola");
  await strona.goto(`${adres}#cwicz/rytm/latwy`);
  await strona.locator(".karta-trybu", { hasText: "Graj na gitarze" }).dblclick();
  await strona.getByRole("button", { name: "Zakończ ćwiczenie rytmu" }).click();
  await strona.waitForTimeout(1500);
  assert.deepEqual(await stanDzwiekow(strona), { zyweSciezki: 0, zaplanowane: 0, wRundzie: false });
  assert.equal(await strona.evaluate(async () => (await import("/mikrofon.js")).aktywny()), false);
  assert.ok(!(await strona.locator("#rytm-koniec").count()), "brak podsumowania po zamknięciu");
  assert.deepEqual(bledy, []);
  await kontekst.close();
});

test("Rytm: schowanie aplikacji w trakcie stukania przerywa ćwiczenie, metronom cichnie, wynik nie jest zapisany", async () => {
  const { kontekst, strona, bledy } = await nowaKarta(TELEFON);
  await sledzDzwieki(strona);
  await strona.goto(adres);
  await przywitaj(strona, "Ola");
  await strona.goto(`${adres}#cwicz/rytm/latwy`);
  await strona.locator(".karta-trybu", { hasText: "Stukaj" }).click();
  await strona.locator(".pad-rytmu").waitFor();
  await strona.waitForTimeout(300);
  await schowajAplikacje(strona);
  await strona.locator(".rytm [role=alert]", { hasText: "schowana" }).waitFor({ timeout: 5000 });
  assert.deepEqual(await stanDzwiekow(strona), { zyweSciezki: 0, zaplanowane: 0, wRundzie: false });
  assert.equal(aktywny(await dokument(strona)).rekordy["rytm.stuk.latwy"], undefined);
  assert.deepEqual(bledy, []);
  await kontekst.close();
});

test("Nuty w locie z mikrofonem: podwójny start, potem schowanie aplikacji: gra przerwana z komunikatem, mikrofon wyłączony", async () => {
  const kontekst = await zMikrofonem.newContext({ ...TELEFON, serviceWorkers: "block", permissions: ["microphone"] });
  const strona = await kontekst.newPage();
  const bledy = [];
  strona.on("pageerror", (e) => bledy.push(e.message));
  await sledzDzwieki(strona);
  await strona.goto(adres);
  await przywitaj(strona, "Ola");
  await strona.goto(`${adres}#cwicz/lot/latwy`);
  await strona.locator("#lot-mikrofon").check();
  await strona.getByRole("button", { name: "Start" }).dblclick();
  await strona.locator(".lot .odpowiedz").first().waitFor();
  await strona.waitForTimeout(500);
  assert.equal((await stanDzwiekow(strona)).zyweSciezki, 1, "jeden strumień mimo podwójnego startu");
  await schowajAplikacje(strona);
  await strona.locator(".lot [role=alert]", { hasText: "schowana" }).waitFor({ timeout: 5000 });
  assert.deepEqual(await stanDzwiekow(strona), { zyweSciezki: 0, zaplanowane: 0, wRundzie: false });
  assert.equal(aktywny(await dokument(strona)).rekordy["lot.latwy"], undefined);
  assert.deepEqual(bledy, []);
  await kontekst.close();
});

test("Ścieżka: odpowiedź na prośbę o mikrofon po wyjściu z ekranu nie rysuje Ścieżki na innym ekranie", async () => {
  const { kontekst, strona, bledy } = await nowaKarta(KOMPUTER);
  // Uczeń długo nie odpowiada na pytanie o zgodę, a w tym czasie przechodzi dalej.
  await strona.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () => new Promise((_, nie) => setTimeout(() => nie(new DOMException("brak", "NotAllowedError")), 1200));
  });
  await strona.goto(adres);
  await przywitaj(strona, "Ola");
  await strona.goto(`${adres}#cwicz/sciezka/kotek`);
  await strona.getByRole("button", { name: "Włącz mikrofon i graj" }).click();
  await strona.goto(`${adres}#cwicz`);
  await strona.waitForTimeout(2000);
  assert.equal(await strona.getByRole("button", { name: "Włącz mikrofon i graj" }).count(), 0, "Ścieżka nie wróciła");
  assert.ok(await strona.locator("#ekran-cwicz").isVisible(), "widać ekran Ćwicz");
  assert.deepEqual(bledy, []);
  await kontekst.close();
});
