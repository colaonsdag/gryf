// Każdy ekran aplikacji mieści się w oknie bez przewijania (pion i poziom), na kilku rozmiarach.
// Uruchom: npm run ekrany. Potrzebuje Playwright z Chromium, jak testy przeglądarkowe.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

import { ROZDZIALY } from "../akademia/index.js";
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
};

// Najmniejsza dopuszczalna skala: niżej tekst robi się za drobny, więc ekran trzeba przeprojektować.
export const URZADZENIA = {
  "telefon 360×640": { ustawienia: { viewport: { width: 360, height: 640 }, isMobile: true, hasTouch: true }, minSkala: 0.7 },
  "telefon 360×780": { ustawienia: { viewport: { width: 360, height: 780 }, isMobile: true, hasTouch: true }, minSkala: 0.8 },
  "iPhone 390×844": { ustawienia: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, minSkala: 0.85 },
  "tablet 820×1180": { ustawienia: { viewport: { width: 820, height: 1180 }, isMobile: true, hasTouch: true }, minSkala: 0.85 },
  "komputer 1280×800": { ustawienia: { viewport: { width: 1280, height: 800 } }, minSkala: 0.85 },
};

const TRASY = [
  "start",
  "akademia",
  ...ROZDZIALY.map((r) => `akademia/${r.id}`),
  "cwicz",
  "cwicz/quiz/dzwiek/latwy",
  "cwicz/quiz/nazwa/latwy",
  "cwicz/quiz/nutka/sredni",
  "cwicz/quiz/progi/trudny",
  "cwicz/quiz/nazwa/trudny",
  "cwicz/powtorka",
  "cwicz/blitz/latwy",
  "cwicz/lot/sredni",
  "cwicz/rytm/latwy",
  "cwicz/pojedynek",
  "cwicz/graj/latwy",
  "cwicz/echo/sredni",
  "cwicz/sciezka",
  "poznaj",
  "stroik",
  "metronom",
  "postepy",
];

let serwer;
let adres;
let przegladarka;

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
  // Fałszywy mikrofon (sygnał testowy), żeby ćwiczenia z gitarą też dało się uruchomić.
  przegladarka = await chromium.launch({ args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"] });
  if (czyStaryTelefon()) staryTelefonWKazdymKontekscie(przegladarka);
});

test.after(async () => {
  await przegladarka?.close();
  serwer?.close();
});

// Profil z otwartymi wszystkimi rozdziałami, żeby dało się wejść do każdej lekcji.
function wszystkoOtwarte() {
  const d = JSON.parse(localStorage.getItem("gryf.dane"));
  const p = d.profile[d.aktywny];
  const dzis = new Date().toISOString().slice(0, 10);
  for (const [lekcje, rozdzial] of window.__rozdzialy) {
    for (const l of lekcje) p.akademia.lekcje[l] = dzis;
    p.akademia.bossy[rozdzial] = { procent: 100, gwiazdki: 3 };
  }
  localStorage.setItem("gryf.dane", JSON.stringify(d));
}

// Stan ekranu po dopasowaniu: przewijanie strony, wystająca treść, przewijane wnętrza, skala.
async function zmierz(strona) {
  await strona.waitForTimeout(350);
  return strona.evaluate(() => {
    const dok = document.documentElement;
    const ekran = document.querySelector("#tresc > .ekran:not([hidden])");
    const przewijane = [];
    for (const e of document.querySelectorAll("body *")) {
      if (e.closest("[hidden]") || e.closest(".dla-czytnika")) continue;
      const s = getComputedStyle(e);
      const ox = s.overflowX;
      const oy = s.overflowY;
      if ((["auto", "scroll"].includes(oy) && e.scrollHeight > e.clientHeight + 1) || (["auto", "scroll"].includes(ox) && e.scrollWidth > e.clientWidth + 1)) {
        przewijane.push(`${e.tagName.toLowerCase()}.${[...e.classList].join(".")}`);
      }
    }
    return {
      strona: { h: dok.scrollHeight - innerHeight, w: dok.scrollWidth - innerWidth },
      ekran: ekran ? { h: ekran.scrollHeight - ekran.clientHeight, w: ekran.scrollWidth - ekran.clientWidth, id: ekran.id } : null,
      skala: ekran ? Number(ekran.style.zoom || 1) : 1,
      przewijane,
    };
  });
}

async function sprawdzOkno(strona, opis, bledy) {
  const okno = strona.locator("dialog[open]");
  await okno.waitFor();
  const w = await okno.evaluate((d) => ({ h: d.scrollHeight - d.clientHeight, dol: d.getBoundingClientRect().bottom - innerHeight, gora: d.getBoundingClientRect().top }));
  if (w.h > 1 || w.dol > 1 || w.gora < -1) bledy.push(`${opis}: wystaje (${JSON.stringify(w)})`);
  await strona.keyboard.press("Escape");
  await okno.waitFor({ state: "detached" }).catch(() => {});
}

function sprawdz(m, opis, minSkala, bledy) {
  if (m.strona.h > 1 || m.strona.w > 1) bledy.push(`${opis}: strona się przewija (${m.strona.h} px w pionie, ${m.strona.w} px w poziomie)`);
  if (m.ekran && (m.ekran.h > 1 || m.ekran.w > 1)) bledy.push(`${opis}: treść wystaje poza ekran (${m.ekran.h} px w pionie, ${m.ekran.w} px w poziomie)`);
  if (m.przewijane.length) bledy.push(`${opis}: przewijane elementy ${m.przewijane.join(", ")}`);
  if (m.skala < minSkala) bledy.push(`${opis}: za mała skala ${m.skala.toFixed(2)} (min ${minSkala})`);
}

for (const [nazwa, { ustawienia, minSkala }] of Object.entries(URZADZENIA)) {
  test(`jeden ekran bez przewijania: ${nazwa}`, async () => {
    const kontekst = await przegladarka.newContext({ ...ustawienia, serviceWorkers: "block" });
    const strona = await kontekst.newPage();
    const bledy = [];
    const bledyStrony = [];
    strona.on("pageerror", (e) => bledyStrony.push(e.message));
    await strona.addInitScript((r) => (window.__rozdzialy = r), ROZDZIALY.map((r) => [r.lekcje.map((l) => l.id), r.id]));
    await strona.goto(`${adres}#start`);

    // Okno powitania też musi się zmieścić.
    const okno = strona.locator("dialog[open]");
    await okno.waitFor();
    const wymiaryOkna = await okno.evaluate((d) => ({ h: d.scrollHeight - d.clientHeight, dol: d.getBoundingClientRect().bottom - innerHeight }));
    if (wymiaryOkna.h > 1 || wymiaryOkna.dol > 1) bledy.push(`okno powitania: wystaje (${JSON.stringify(wymiaryOkna)})`);
    // Przewijanie w trakcie: zapisz, czy któreś okno dialogowe albo strona się przewinęły.
    await strona.fill("#imie-nowe", "Ola");
    await okno.locator("button.glowny").click();
    await strona.evaluate(wszystkoOtwarte);
    await strona.reload();

    for (const trasa of TRASY) {
      await strona.goto(`${adres}#${trasa}`);
      sprawdz(await zmierz(strona), trasa, minSkala, bledy);
    }

    // Gry i ćwiczenia w trakcie: kliknij przycisk startu i zmierz ekran gry.
    const wTrakcie = [
      ["cwicz/blitz/latwy", ".podsumowanie button.glowny", 4200],
      ["cwicz/lot/sredni", ".podsumowanie button.glowny", 1500],
      ["cwicz/pojedynek", ".podsumowanie button.glowny", 400],
      ["cwicz/rytm/latwy", ".karta-trybu >> nth=1", 1500],
      ["cwicz/graj/latwy", ".podsumowanie button.glowny", 1200],
      ["cwicz/echo/latwy", ".podsumowanie button.glowny", 1200],
      ["cwicz/sciezka/" + (await strona.evaluate(async () => (await import("./melodie.js")).MELODIE[0].id)), ".podsumowanie button.glowny", 1200],
      [`akademia/${ROZDZIALY[0].id}/boss`, ".podsumowanie button.glowny", 400],
    ];
    for (const [trasa, przycisk, czekaj] of wTrakcie) {
      await strona.goto(`${adres}#${trasa}`);
      await strona.locator(przycisk).first().click();
      await strona.waitForTimeout(czekaj);
      sprawdz(await zmierz(strona), `${trasa} w trakcie`, minSkala, bledy);
      if (trasa === "cwicz/pojedynek") {
        await strona.locator("#tresc > .ekran:not([hidden]) button.glowny").first().click();
        sprawdz(await zmierz(strona), `${trasa}, pytanie`, minSkala, bledy);
      }
    }

    // Quiz: stan po odpowiedzi i ekran wyniku po całej rundzie.
    await strona.goto(`${adres}#cwicz/quiz/nutka/latwy`);
    for (let i = 0; i < 10; i++) {
      await strona.locator(".odpowiedz:not([disabled])").first().click();
      if (i === 0) sprawdz(await zmierz(strona), "quiz po odpowiedzi", minSkala, bledy);
      await strona.locator(".informacja button.glowny").click();
    }
    sprawdz(await zmierz(strona), "quiz: wynik rundy", minSkala, bledy);

    // Okna dialogowe: opis odznaki i nowy profil.
    await strona.goto(`${adres}#postepy/odznaki`);
    await strona.locator(".odznaka").first().click();
    await sprawdzOkno(strona, "okno odznaki", bledy);
    await strona.goto(`${adres}#postepy/profil`);
    await strona.getByRole("button", { name: "Dodaj" }).click();
    await sprawdzOkno(strona, "okno profilu", bledy);

    // Wszystkie kroki pierwszej lekcji każdego rozdziału, dopóki da się iść „Dalej” bez odpowiadania.
    for (const r of ROZDZIALY) {
      const l = r.lekcje[0];
      await strona.goto(`${adres}#akademia/${r.id}/${l.id}`);
      for (let krok = 1; krok <= 12; krok++) {
        sprawdz(await zmierz(strona), `lekcja ${l.id}, krok ${krok}`, minSkala, bledy);
        const dalej = strona.locator(".przycisk-dalej:not([disabled])");
        if (!(await dalej.count()) || !(await dalej.isVisible())) break;
        await dalej.click();
        if (await strona.locator("#lekcja-koniec").count()) break;
      }
    }

    await kontekst.close();
    assert.deepEqual(bledyStrony, [], "bez wyjątków na stronie");
    assert.deepEqual(bledy, [], `ekrany do poprawy:\n${bledy.join("\n")}`);
  });
}
