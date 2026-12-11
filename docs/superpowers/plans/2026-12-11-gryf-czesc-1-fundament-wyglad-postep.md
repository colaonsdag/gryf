# Gryf 2.0, część 1: fundament, wygląd, postęp — plan budowy

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Etapy 0–2 projektu: wspólny magazyn i silnik punktów, trzy poziomy trudności, nowy profesjonalny wygląd całej aplikacji z nową nawigacją, pulpit Start, ekran Postępy, profile i kopia do pliku. Po tej części aplikacja jest kompletna i gotowa dla uczniów (bez Akademii, mikrofonu w ćwiczeniach i nowych gier — to część 2).

**Architecture:** Czyste rdzenie (`*-rdzen.js`, bez DOM, czas i losowość przez parametry, testy `node:test`) + cienkie warstwy przeglądarkowe. Moduły zgłaszają odpowiedzi przez szynę `zdarzenia.js`; usługa `postep.js` stosuje je do profilu (rdzeń `postep-rdzen.js`), zapisuje przez `magazyn.js` i ogłasza nagrody. Ekrany są modułami z `zbuduj/wejdz/wyjdz`, przełączanymi przez router w `widok.js`.

**Tech Stack:** czysty JavaScript (moduły ES), SVG, CSS ze zmiennymi, Web Audio, PWA; `node --test` i Playwright tylko jako narzędzia deweloperskie.

**Spec:** `docs/superpowers/specs/2026-12-10-gryf-akademia-design.md`

## Global Constraints

- Bez kroku budowania i bez bibliotek w aplikacji; GitHub Pages z gałęzi `main`.
- CSP `default-src 'self'`: żadnych zewnętrznych zasobów, żadnych `<style>` ani atrybutów `style` w HTML; styl z JS tylko przez CSSOM (`element.style.x = ...`).
- Język polski, polskie nazwy dźwięków (c d e f g a h, cis/des, b); identyfikatory w kodzie po polsku, jak w istniejącym kodzie.
- Bez ocen 1–6, bez trybu nauczyciela, bez PIN-ów; bez założeń o wieku/klasie ucznia.
- Trzy poziomy trudności o identyfikatorach `latwy`, `sredni`, `trudny` i nazwach „łatwy”, „średni”, „trudniejszy”.
- Kolor nigdy nie jest jedynym nośnikiem informacji; kontrast WCAG AA; animacje wyłączane przy `prefers-reduced-motion`.
- Nic nie ginie: obecne klucze `gryf.wyniki`, `gryf.czas`, `gryf.metronom` są migrowane lub dalej czytane.
- Każdy nowy plik aplikacji trafia na listę `sw.js` przez `narzedzia/publikuj.mjs`.
- Pierwsze ładowanie ≤ ~600 KB.

## Review Focus

1. Zepsute lub obce dane w `localStorage` (ręcznie zmienione, z innej wersji) → aplikacja startuje z czystym profilem, nie z białym ekranem. Test: `migruj` z `"{"`, `[]`, `{wersja: 99}`, profilem bez pól.
2. Zmiana dnia o północy i strefa czasowa → seria dni liczona po lokalnej dacie urządzenia, nie po UTC. Test: `kluczDnia(new Date(2026, 11, 31, 23, 59))` daje `"2026-12-31"`.
3. Import pliku z innego programu, uszkodzonego lub zbyt dużego (>1 MB) → czytelny komunikat, aktualny profil nietknięty. Test w `magazyn-rdzen.test.js`.
4. Brak dostępu do `localStorage` (tryb prywatny Safari) → aplikacja działa w pamięci i mówi, że postęp nie zostanie zapisany. Test: `magazyn.js` z rzucającym `localStorage` w Playwright.
5. Bardzo szybkie stukanie po odpowiedzi (podwójne zgłoszenie) → punkty naliczone raz. Test w quizie (Playwright): dwukrotny klik w odpowiedź daje jedno zdarzenie `odpowiedz`.

---

## Struktura plików

| Plik | Odpowiedzialność |
|---|---|
| `package.json` | tylko skrypty deweloperskie: `test`, `publikuj`, `zrzuty` |
| `testy/*.test.js` | testy `node:test` rdzeni |
| `testy/przegladarka.mjs` | test dymny Playwright + zrzuty ekranów |
| `narzedzia/publikuj.mjs` | generuje `sw.js` (lista plików, skrót) ze `sw-rdzen.js` |
| `zdarzenia.js` | szyna zdarzeń |
| `trudnosc-rdzen.js` | 3 poziomy: pule miejsc/klas, czasy, mnożniki, kolory |
| `quiz-rdzen.js` (zmiana) | losowanie z trudnością i wagami opanowania; klucz umiejętności pytania |
| `magazyn-rdzen.js` / `magazyn.js` | schemat dokumentu, migracja, eksport/import / zapis w przeglądarce, trwałość |
| `postep-rdzen.js` / `postep.js` | punkty, powtórki, opanowanie, rangi, seria, cel, odznaki / usługa aktywnego profilu |
| `czcionki/*.woff2`, `czcionki/OFL.txt` | Nunito i Fredoka (latin + latin-ext) |
| `style.css` (przepisany) | system wizualny, motyw jasny i „Scena”, komponenty, druk |
| `widok.js` | router, nawigacja dolna/boczna, przejścia ekranów |
| `ui.js` | komponenty: nagłówek ekranu, kafelek, pasek postępu, licznik, toast nagrody, konfetti, wybór trudności |
| `maskotka.js` | Gryfek w SVG, nastroje |
| `dzwieki-ui.js` | syntezowane dźwięki interfejsu |
| `gryf.js`, `pieciolinia.js` (zmiana) | nowy wygląd, kolory dźwięków, mapa opanowania |
| `ekrany/start.js` | pulpit |
| `ekrany/cwicz.js` | centrum ćwiczeń: karty quizów, Poznaj gryf |
| `quizy.js` (zmiana) | runda quizu na nowym silniku, eksportuje `uruchomQuiz` |
| `ekrany/postepy.js` | punkty, ranga, mapy, odznaki, powtórki, profile, kopia, druk |
| `ekrany/narzedzia.js` | stroik i metronom (istniejący kod) w nowym układzie |
| `ikony/*` | nowa ikona z Gryfkiem (PNG renderowane z SVG Playwrightem) |

---

### Task 1: Narzędzia deweloperskie i testy istniejących rdzeni

**Files:** Create `package.json`, `testy/quiz-rdzen.test.js`, `testy/stroik-rdzen.test.js`, `testy/wysokosc.test.js`, `testy/sw-rdzen.test.js`, `testy/pieciolinia-rdzen.test.js`, `narzedzia/publikuj.mjs`.

**Interfaces:** Produces `npm test` (= `node --test testy/`), `npm run publikuj` (przepisuje `sw.js`).

- [ ] Testy obecnego zachowania (charakteryzacja): `czestotliwoscMidi(69)===440`, `centyMiedzy(440*2**(1/12),440)≈100`, `slowoPolton(1|2|5|12|22)` → „półton|półtony|półtonów|półtonów|półtony”, `wykryjWysokosc(szarpnietaStruna(110,48000,0.3).subarray(4800, 4800+4096), 48000)` w ±5 centów od 110, cisza → `null`; `liniePomocnicze(10)` → `[10]`, `(-2)` → `[-2]`; `plikZAdresu("https://x/g/","https://x/g/")==="index.html"`.
- [ ] `npm test` — PASS.
- [ ] `narzedzia/publikuj.mjs`: zbiera wszystkie pliki aplikacji (bez `testy/`, `narzedzia/`, `docs/`, `node_modules/`, `.git`, `package*.json`, `sw.js`, `*.md`), sortuje, liczy SHA-256 z treści (pierwsze 16 znaków hex), składa `sw.js` = nagłówek `// Wygenerowane przez narzedzia/publikuj.mjs. Nie edytuj.` + `SKROT` + `PLIKI` + treść `sw-rdzen.js` bez słów `export ` + obecna część obsługi zdarzeń (przeniesiona do `narzedzia/sw-szablon.js`).
- [ ] Uruchom na niezmienionym repozytorium: `sw.js` różni się od obecnego tylko nagłówkiem i skrótem.
- [ ] Commit.

### Task 2: Szyna zdarzeń i poziomy trudności

**Files:** Create `zdarzenia.js`, `trudnosc-rdzen.js`, `testy/trudnosc-rdzen.test.js`, `testy/zdarzenia.test.js`.

**Interfaces — Produces:**
- `nasluchuj(typ: string, fn: (dane) => void): () => void` (zwraca wypisanie), `zglos(typ: string, dane: object): void`. Błąd w jednym słuchaczu nie zatrzymuje pozostałych.
- `TRUDNOSCI: ["latwy","sredni","trudny"]`, `POZIOMY: {latwy:{nazwa:"łatwy", mnoznik:1, czasS:20, kolory:"pelne", maxProg:3, znaki:false}, sredni:{nazwa:"średni", mnoznik:2, czasS:10, kolory:"blade", maxProg:5, znaki:true}, trudny:{nazwa:"trudniejszy", mnoznik:3, czasS:5, kolory:"brak", maxProg:12, znaki:true}}`.
- `sprawdzTrudnosc(x): "latwy"|"sredni"|"trudny"` (domyślnie `latwy`).
- `miejscaPoziomu(trudnosc, dane): Miejsce[]` — łatwy: miejsca z `maxProg≤3` i `nazwa_b===null` (17 miejsc = dawny poziom 2); średni: wszystkie z `prog≤5` (36); trudny: wszystkie 78.
- `klasySluchu(trudnosc): number[]` — `[0,2,4,5,7]`, `[0,2,4,5,7,9,11]`, `0..11`.

- [ ] Testy z liczbami powyżej (17/36/78, długości klas), `sprawdzTrudnosc("x")==="latwy"`, słuchacz rzucający wyjątek nie blokuje drugiego.
- [ ] Implementacja, `npm test` PASS, commit.

### Task 3: Quiz-rdzeń na trzech poziomach z wagami

**Files:** Modify `quiz-rdzen.js`, Test `testy/quiz-rdzen.test.js`.

**Interfaces:**
- Consumes `miejscaPoziomu`, `klasySluchu`, `POZIOMY`.
- Produces: `losujRunde(rodzaj, trudnosc, dane, rng, waga?: (kluczUmiejetnosci) => number): Pytanie[]` (10 pytań, bez dwóch identycznych pod rząd; `waga` domyślnie 1, losowanie bez zwracania proporcjonalne do wagi), `kluczUmiejetnosci(pytanie, dane): string` (`nazwa`/`progi` → `miejsce:S-P`; `nutka` → `nuta:POZ:ZNAK` z `ZNAK` ∈ `-|krzyzyk|bemol`; `dzwiek` → `sluch:KLASA`), `przyciskiKlas(rodzaj, trudnosc, dane)`, `limitCzasu(trudnosc)`. Usunięte: `czyWyzej`, `LIMITY_CZASU`, `sprawdzLimit`. `kluczWyniku(rodzaj, trudnosc)` = `${rodzaj}.${trudnosc}`.
- Łatwy poziom zawsze w zapisie bez bemoli (`zapis:"krzyzyk"`; i tak tylko dźwięki bez znaków).

- [ ] Testy: waga 1000 dla jednego klucza → ten klucz pojawia się w ≥ 1 z 10 pytań w 100% z 50 losowań z `rng` deterministycznym; łatwy `nutka` nigdy nie ma znaku; `kluczUmiejetnosci` dla struny 1 progu 2 w bemolu → `nuta:9:bemol`.
- [ ] Implementacja, PASS, commit.

### Task 4: Magazyn — dokument, migracja, kopia

**Files:** Create `magazyn-rdzen.js`, `magazyn.js`, `testy/magazyn-rdzen.test.js`.

**Interfaces — Produces:**
- `WERSJA = 1`; `nowyProfil({id, imie, kolor, teraz}): Profil`; `Profil = {id, imie, kolor, utworzono, punkty, umiejetnosci:{[klucz]:{pudelko, termin, dobrze, zle, ostatnio}}, dni:{[YYYY-MM-DD]:{punkty, odpowiedzi, dobre, ms}}, seria:{dlugosc, najdluzsza, ostatniDzien, ochrona}, odznaki:{[id]:YYYY-MM-DD}, rekordy:{[klucz]:{wynik, czas, punkty}}, akademia:{lekcje:{}, bossy:{}}, ustawienia:{trudnosc, dzwiekiUI, motyw:"auto"|"jasny"|"scena", celDnia, kolory}}`.
- `migruj(surowy, stare:{wyniki, czas}, teraz): Dokument` — `Dokument = {wersja, aktywny, profile:{[id]:Profil}}`. Każde wejście daje poprawny dokument; brakujące pola profilu uzupełniane domyślnymi; dawne `gryf.wyniki` (`rodzaj.poziom.limit`) przenoszone do `rekordy` jako `rodzaj.latwy` (poziomy 1–2), `rodzaj.sredni` (3), `rodzaj.trudny` (4), lepszy wynik wygrywa.
- `eksportuj(profil, teraz): string` → JSON `{format:"gryf-kopia", wersja, zapisano, profil}`; `importuj(tekst): {ok:true, profil} | {ok:false, blad:string}` (polskie komunikaty; limit 1 000 000 znaków).
- `magazyn.js`: `wczytajDokument(teraz): {dokument, trwaly:boolean}`, `zapiszDokument(d): boolean`, `poprosOTrwalosc(): Promise<boolean>`; klucz `gryf.dane`.

- [ ] Testy: Review Focus 1 i 3; migracja `{"nutka.4.10":{wynik:9,czas:30}}` → `rekordy["nutka.trudny"]`.
- [ ] Implementacja, PASS, commit.

### Task 5: Silnik postępu (rdzeń)

**Files:** Create `postep-rdzen.js`, `testy/postep-rdzen.test.js`.

**Interfaces — Produces:**
- `kluczDnia(date: Date): string` (lokalna data), `roznicaDni(a, b): number`.
- `INTERWALY_DNI = [0,1,2,4,8,16]`; `mnoznikSerii(seria) = seria>=10 ? 3 : seria>=5 ? 2 : 1`.
- `punktyZaOdpowiedz({dobrze, trudnosc, seria, czasMs}): number` = `dobrze ? (10 + (czasMs<2000 ? 5 : czasMs<4000 ? 2 : 0)) * POZIOMY[trudnosc].mnoznik * mnoznikSerii(seria) : 0`.
- `zastosujOdpowiedz(profil, {umiejetnosc, dobrze, czasMs, trudnosc, seria, dzis}): {profil, punkty, nagrody}` — niemutujące; Leitner: dobrze → `pudelko=min(5,p+1)`, `termin = dzis + INTERWALY_DNI[pudelko]`; źle → `pudelko=1`, `termin=dzis`; aktualizuje `dni[dzis]`, `seria`, odznaki, rangę.
- `zastosujUkonczenie(profil, {rodzaj, id, wynik, czas, punkty, dzis}): {profil, nagrody}` — rekordy, bonusy, odznaki.
- `opanowanie(stan): number 0..1` = brak → 0; inaczej `0.7*pudelko/5 + 0.3*dobrze/(dobrze+zle)`.
- `wagaPowtorki(stan, dzis): number` — brak → 3; zaległa → `4 + min(6, dni zaległości)`; inaczej `1/(1+pudelko)`.
- `RANGI` (7): Adept 0, Uczeń strun 300, Grajek 1000, Muzyk 2500, Mistrz progów 5000, Mistrz gryfu 10000, Wirtuoz 20000; `ranga(punkty): {indeks, nazwa, od, nastepna, doNastepnej}`.
- Seria dni: dzień liczy się przy pierwszej dobrej odpowiedzi; luka 1 dnia raz w tygodniu (ISO) jest wybaczona (`ochrona` = klucz tygodnia użycia).
- `ODZNAKI`: tablica `{id, nazwa, opis, ikona, sprawdz(profil, dzis): boolean}` — co najmniej: `pierwsze-kroki` (10 dobrych), `puste-struny` (6 pustych strun opanowanie ≥0.6), `i-pozycja` (miejsca łatwego ≥0.6), `piaty-prog`, `caly-gryf` (78 miejsc ≥0.6), `nutki-20`, `ucho` (12 klas słuchu ≥0.6), `seria-3`, `seria-7`, `seria-30`, `bez-pomylki` (runda 10/10), `blyskawica` (runda trudna 10/10), `cel-dnia`, `tysiac`, `nocny-marek`? — nie (brak zachęt do grania nocą). 
- `postepDnia(profil, dzis): {punkty, cel, procent, gotowe}`; `doPowtorki(profil, dzis, ile): string[]` (klucze zaległe, najsłabsze pierwsze).
- `nagrody` = `[{rodzaj:"odznaka", id} | {rodzaj:"ranga", indeks} | {rodzaj:"cel"} | {rodzaj:"rekord", klucz}]`.

- [ ] Testy: wartości punktów (`{dobrze, trudny, seria 10, 1500 ms}` → 135), Leitner, Review Focus 2, wybaczona luka i druga luka w tym samym tygodniu zeruje serię, odznaka przyznana raz.
- [ ] Implementacja, PASS, commit.

### Task 6: Usługa postępu

**Files:** Create `postep.js`.

**Interfaces — Produces:** `uruchomPostep(teraz=()=>new Date())`, `profil(): Profil`, `profile(): Profil[]`, `zglosOdpowiedz({umiejetnosc, dobrze, czasMs, trudnosc, seria, zrodlo}): number` (punkty), `zglosUkonczenie({...}): Nagroda[]`, `ustawienie(nazwa, wartosc)`, `dodajProfil(imie, kolor)`, `przelaczProfil(id)`, `usunProfil(id)`, `wagaDla(klucz): number`, `eksport(): string`, `importuj(tekst): {ok, blad?}`, `trwaly(): boolean`. Po każdej zmianie: `zglos("postep", {profil})`, każda nagroda: `zglos("nagroda", nagroda)`.

- [ ] Sprawdzenie w Playwright w Task 12 (to warstwa przeglądarkowa). Commit.

### Task 7: System wizualny, czcionki, ikona, maskotka, dźwięki UI

**Files:** Create `czcionki/*`, `maskotka.js`, `dzwieki-ui.js`, `ui.js`; rewrite `style.css`; regenerate `ikony/*`.

**Interfaces — Produces:**
- CSS: zmienne `--tlo --powierzchnia --tekst --cichy --akcent --akcent-2 --dobrze --zle --zloto --promien --cien-1..3 --k0..--k11` (kolory dźwięków), `[data-motyw="scena"]`, klasy komponentów `.przycisk(.glowny|.duzy|.cichy)`, `.kafel`, `.karta`, `.chip`, `.pasek-postepu`, `.toast`.
- `rysujGryfka({nastroj:"radosc"|"zacheta"|"mysli"|"swieto"|"spi", rozmiar}): SVGElement`.
- `dzwiekUI(rodzaj:"dobrze"|"zle"|"seria"|"nagroda"|"klik"|"start")` (wycisza się przy `ustawienia.dzwiekiUI=false`).
- `ui.js`: `naglowekEkranu({tytul, podtytul, wstecz})`, `kafel({tytul, opis, ikona, href|onclick, znaczek})`, `pasekPostepu(procent, etykieta)`, `wyborTrudnosci(aktualna, onZmiana)`, `pokazNagrode(nagroda)`, `konfetti()`, `licznik(element, od, do)`.

- [ ] Zrzuty ekranu (Task 12) pokazują oba motywy; kontrast tekstu sprawdzony skryptem (AA ≥ 4.5).
- [ ] Commit.

### Task 8: Nawigacja i router

**Files:** Create `widok.js`, `ekrany/narzedzia.js`; modify `index.html`, `app.js`.

**Interfaces:** ekran = `{id, zbuduj(kontener), wejdz(parametry: string[]), wyjdz()}`; trasy `#start`, `#cwicz[/quiz/<rodzaj>/<trudnosc>]`, `#poznaj`, `#stroik`, `#metronom`, `#postepy`; dawne `#quizy` → `#cwicz`, `#gryf` → `#poznaj`. Pasek: Start, Ćwicz, Narzędzia (Stroik/Metronom), Postępy (Akademia dochodzi w części 2 — bez pustej zakładki).

- [ ] Commit.

### Task 9: Gryf i pięciolinia w nowym wyglądzie

**Files:** Modify `gryf.js`, `pieciolinia.js`.

**Interfaces:** `zbudujGryf(..., {kolory:"pelne"|"blade"|"brak", mapa?:(miejsce)=>0..1})` + `gryf.pokazMape(fn)`, `gryf.blysk(m)`; `rysujPieciolinie({..., kolory})`. Drewno (gradient), progi metalowe, perłowe znaczniki, drganie struny po trafieniu (CSS, wyłączane przy reduced motion).

- [ ] Commit.

### Task 10: Quizy na nowym silniku i ekran Ćwicz

**Files:** Modify `quizy.js`, `poznaj.js`; create `ekrany/cwicz.js`.

- Runda: wybór trudności zamiast poziomów i osobnego czasu; licznik punktów i serii trafień, „+N” przy odpowiedzi, mnożnik serii, dźwięki UI, maskotka na końcu rundy, rekord → konfetti; każda odpowiedź → `postep.zglosOdpowiedz`, koniec rundy → `postep.zglosUkonczenie({rodzaj:"quiz", id:`${rodzaj}.${trudnosc}`, wynik, czas, punkty})`; pytania ważone `postep.wagaDla`. Review Focus 5.

- [ ] Commit.

### Task 11: Start i Postępy

**Files:** Create `ekrany/start.js`, `ekrany/postepy.js`.

- Start: powitanie z Gryfkiem i imieniem, ranga z paskiem do następnej, cel dnia (pierścień), seria dni, „Powtórka dnia” (10 najbardziej zaległych umiejętności jako runda quizu mieszanego), szybkie kafle ćwiczeń, miniatura mapy gryfu; przy pierwszym uruchomieniu — powitanie i imię.
- Postępy: punkty, ranga, seria (obecna/najdłuższa), wykres punktów z 7 dni (słupki SVG), mapa gryfu 6×13, mapa nut, odznaki (zdobyte/do zdobycia), lista do powtórki, rekordy; profile (dodaj/przełącz/usuń z potwierdzeniem), kopia (pobierz/wczytaj), ustawienia (motyw, dźwięki, cel dnia, kolory dźwięków), drukuj. Review Focus 4: komunikat o braku zapisu.

- [ ] Commit.

### Task 12: Weryfikacja w przeglądarce i publikacja

**Files:** Create `testy/przegladarka.mjs`.

- [ ] Playwright: start bez danych → powitanie; z danymi starej wersji → rekordy widoczne; runda quizu łatwego od początku do końca na telefonie (390×844) i komputerze; zdobyte punkty widoczne na Start i w Postępach; eksport → import; motyw Scena; brak błędów w konsoli i naruszeń CSP; `npm run publikuj`, `npm test`.
- [ ] Zrzuty ekranów do przejrzenia; poprawki; commit, push, pull request do `main`.
