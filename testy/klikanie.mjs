// „Małpka”: losowe stukanie po całej aplikacji na kilku telefonach, z wyłapywaniem błędów.
// Uruchom: npm run klikanie (GRYF_KROKI=liczba kroków na urządzenie, GRYF_ZIARNO=ziarno losowania,
// GRYF_STARY_TELEFON=1 na udawanym starszym telefonie). Każdy błąd podaje ziarno i krok, żeby dało się go powtórzyć.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { rng } from "./pomoc.js";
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
const KROKI = Number(process.env.GRYF_KROKI) || 250;
const ZIARNO = Number(process.env.GRYF_ZIARNO) || 7;

const URZADZENIA = {
  "mały Android 360×640": { viewport: { width: 360, height: 640 }, isMobile: true, hasTouch: true },
  "iPhone 390×844": { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
  "telefon poziomo 844×390": { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true },
  "tablet 820×1180": { viewport: { width: 820, height: 1180 }, isMobile: true, hasTouch: true },
};

let serwer;
let adres;
let przegladarka;

test.before(async () => {
  serwer = createServer(async (zad, odp) => {
    const sciezka = decodeURIComponent(new URL(zad.url, "http://x").pathname);
    const plik = join(KORZEN, sciezka === "/" ? "index.html" : sciezka);
    if (!plik.startsWith(KORZEN)) return odp.writeHead(403).end();
    try {
      odp.writeHead(200, { "content-type": TYPY[extname(plik)] || "application/octet-stream" }).end(await readFile(plik));
    } catch {
      odp.writeHead(404).end();
    }
  });
  await new Promise((r) => serwer.listen(0, "127.0.0.1", r));
  adres = `http://127.0.0.1:${serwer.address().port}/`;
  przegladarka = await chromium.launch({ args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--autoplay-policy=no-user-gesture-required"] });
  if (czyStaryTelefon()) staryTelefonWKazdymKontekscie(przegladarka);
});

test.after(async () => {
  await przegladarka?.close();
  serwer?.close();
});

// Co da się stuknąć: widoczne, włączone, w aplikacji (bez linków na zewnątrz).
async function cele(strona) {
  return strona.evaluate(() => {
    const widoczny = (e) => {
      const r = e.getBoundingClientRect();
      if (r.width < 2 || r.height < 2 || r.bottom < 0 || r.right < 0 || r.top > innerHeight || r.left > innerWidth) return false;
      const s = getComputedStyle(e);
      return s.visibility !== "hidden" && s.display !== "none" && Number(s.opacity) > 0.05;
    };
    for (const stary of document.querySelectorAll("[data-malpka]")) stary.removeAttribute("data-malpka");
    const okno = document.querySelector("dialog[open]");
    const zakres = okno || document;
    const lista = [...zakres.querySelectorAll("button, a[href], input:not([type=hidden]), select, summary, [role=button], [tabindex='0'], .pole, svg g[role=button]")]
      .filter((e) => !e.disabled && widoczny(e))
      .filter((e) => !(e.tagName === "A" && /^https?:/.test(e.getAttribute("href") || "") && !e.href.startsWith(location.origin)))
      .filter((e) => !(e.tagName === "INPUT" && e.type === "file"));
    lista.forEach((e, i) => e.setAttribute("data-malpka", String(i)));
    return lista.map((e) => ({ i: e.getAttribute("data-malpka"), tag: e.tagName, typ: e.type || "", tekst: (e.textContent || e.getAttribute("aria-label") || "").trim().slice(0, 30) }));
  });
}

async function bezNapisowBledow(strona) {
  return strona.evaluate(() => {
    const t = document.querySelector(".aplikacja")?.innerText || "";
    const o = [...document.querySelectorAll("dialog[open], .toast")].map((e) => e.innerText).join(" ");
    const m = (t + " " + o).match(/\b(null|undefined|NaN)\b/);
    return m ? m[0] : null;
  });
}

for (const [nazwa, ustawienia] of Object.entries(URZADZENIA)) {
  test(`losowe stukanie (${KROKI} kroków, ziarno ${ZIARNO}): ${nazwa}`, { timeout: 30 * 60 * 1000 }, async (t) => {
    const kontekst = await przegladarka.newContext({ ...ustawienia, serviceWorkers: "block", acceptDownloads: true, permissions: ["microphone"] });
    // Linki na zewnątrz (np. pobranie aplikacji z GitHuba) nie wychodzą do internetu.
    await kontekst.route((u) => !u.href.startsWith(adres), (r) => r.abort());
    const strona = await kontekst.newPage();
    const bledy = [];
    let krok = 0;
    let ostatnie = [];
    strona.on("pageerror", (e) => bledy.push(`krok ${krok} (${ostatnie.join(" → ")}): wyjątek ${e.message}`));
    strona.on("console", (m) => {
      if (m.type() === "error" && !/Failed to load resource|ERR_FAILED/.test(m.text())) bledy.push(`krok ${krok}: konsola ${m.text()}`);
    });
    strona.on("filechooser", () => {});
    strona.on("dialog", (d) => d.dismiss().catch(() => {}));
    await strona.goto(adres);
    const los = rng(ZIARNO + nazwa.length);
    const odwiedzone = new Set();
    for (krok = 0; krok < KROKI; krok++) {
      const r = los();
      try {
        if (r < 0.04) {
          await strona.goBack({ timeout: 3000 }).catch(() => {});
          ostatnie = [...ostatnie.slice(-4), "wstecz"];
        } else if (r < 0.06) {
          await strona.reload();
          ostatnie = [...ostatnie.slice(-4), "odśwież"];
        } else if (r < 0.08) {
          // Schowanie i powrót aplikacji (telefon od mamy, rozmowa).
          await strona.evaluate(() => {
            Object.defineProperty(document, "hidden", { value: true, configurable: true });
            Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true });
            document.dispatchEvent(new Event("visibilitychange"));
            delete document.hidden;
            delete document.visibilityState;
            document.dispatchEvent(new Event("visibilitychange"));
          });
          ostatnie = [...ostatnie.slice(-4), "schowanie"];
        } else if (r < 0.1) {
          await strona.keyboard.press("Escape");
          ostatnie = [...ostatnie.slice(-4), "Escape"];
        } else {
          const lista = await cele(strona);
          if (!lista.length) continue;
          const c = lista[Math.floor(los() * lista.length)];
          const el = strona.locator(`[data-malpka="${c.i}"]`).first();
          ostatnie = [...ostatnie.slice(-4), `${c.tag}${c.typ ? ":" + c.typ : ""} „${c.tekst}”`];
          if (c.tag === "SELECT") {
            const opcje = await el.locator("option").evaluateAll((o) => o.map((x) => x.value));
            await el.selectOption(opcje[Math.floor(los() * opcje.length)], { timeout: 2000 });
          } else if (c.tag === "INPUT" && /^(text|number|search|)$/.test(c.typ)) {
            const liczba = String(Math.floor(los() * 500) - 50);
            await el.fill(c.typ === "number" || los() < 0.5 ? liczba : "Ola", { timeout: 2000 });
            await el.press("Enter", { timeout: 2000 }).catch(() => {});
          } else if (c.tag === "INPUT" && c.typ === "range") {
            await el.fill(String(Math.floor(30 + los() * 210)), { timeout: 2000 }).catch(() => {});
          } else if (los() < 0.1) {
            await el.dblclick({ timeout: 2000 });
          } else {
            await el.click({ timeout: 2000 });
          }
        }
      } catch (e) {
        if (process.env.GRYF_DEBUG) console.log("pominięty krok", krok, ostatnie.at(-1), e.message.split("\n")[0]);
        // element zniknął w międzyczasie albo był zasłonięty: to nie błąd aplikacji
        if (!/Timeout|detached|not attached|intercepts pointer|not visible|outside of the viewport|Target closed|not an HTMLInputElement|did not find some options|Element is not/.test(e.message)) throw e;
      }
      odwiedzone.add(new URL(strona.url()).hash.split("/").slice(0, 3).join("/") || "#start");
      if (krok % 10 === 0) {
        const zly = await bezNapisowBledow(strona).catch(() => null);
        if (zly) bledy.push(`krok ${krok} (${ostatnie.join(" → ")}): na ekranie napis „${zly}”`);
      }
      await strona.waitForTimeout(Math.floor(los() * 120));
    }
    t.diagnostic(`odwiedzone ekrany (${odwiedzone.size}): ${[...odwiedzone].sort().join(" ")}`);
    assert.deepEqual([...new Set(bledy)].slice(0, 15), []);
    await kontekst.close();
  });
}
