# Gryf, część 2: mikrofon, Akademia i gry — plan wdrożenia

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Etapy 3–5 specyfikacji: ćwiczenia z mikrofonem (Zagraj nutę, Echo, Ścieżka), Akademia (7 rozdziałów lekcji z Bossami) i gry (Blitz 60 s, Spadające nuty, Pojedynek, Rytm), wszystko połączone z silnikiem punktów z części 1.

**Architecture:** Czyste rdzenie (`egzaminator-rdzen.js`, `akademia-rdzen.js`, `gry-rdzen.js`) testowane `node --test`; wspólna usługa `mikrofon.js`; ekrany w `ekrany/`; treść lekcji jako dane w `akademia/`. Każdy moduł zgłasza odpowiedzi przez `postep.zglosOdpowiedz` i ukończenia przez `postep.zglosUkonczenie`.

**Tech Stack:** czysty JavaScript (moduły ES), SVG, `<canvas>`, Web Audio, `node:test`, Playwright z fałszywym mikrofonem Chromium (`--use-fake-device-for-media-stream --use-file-for-fake-audio-capture=<wav>`).

**Spec:** `docs/superpowers/specs/2026-12-10-gryf-akademia-design.md` (sekcje 7.4–7.6, 8)

## Global Constraints

- Bez kroku budowania, bez bibliotek, CSP `default-src 'self'` (bez `<style>` i atrybutów `style` w HTML).
- Rdzenie bez DOM, bez `Date.now()` i `Math.random()` w środku: czas i losowość jako parametry.
- Trzy poziomy: `latwy` / `sredni` / `trudny` (w UI „łatwy”, „średni”, „trudniejszy”), mnożniki 1/2/3 z `POZIOMY`.
- Tylko punkty, bez ocen. Wszystko na urządzeniu.
- Mikrofon: bez AGC, bez tłumienia szumów; ćwiczenia z mikrofonem oznaczone „beta”.
- Tryby porównania: **dokładnie** (ten sam MIDI) na średnim i trudniejszym, **nazwa** (dowolna oktawa) na łatwym.
- Stabilność nuty: mediana ≥ 3 kolejnych pomiarów w oknie ~150 ms, rozrzut ≤ 30 centów; echo aplikacji ignorowane do 300 ms po wybrzmieniu.
- Podpowiedź „nastrój gitarę” po 3 kolejnych trafieniach odchylonych > 30 centów w tę samą stronę.
- Unlock rozdziału: Boss poprzedniego ≥ 70%. Gwiazdki Bossa: ≥ 70% → 1, ≥ 85% → 2, 100% → 3.
- Melodie tylko ludowe / domena publiczna.
- Teksty bez form rodzajowych czasowników („Zagraj”, nie „Zagrałeś”).
- Każda nowa sekcja w nawigacji dopiero, gdy działa (bez „wkrótce”).

## Review Focus

1. Brak zgody na mikrofon, brak mikrofonu, odebranie mikrofonu przez system w trakcie ćwiczenia → czytelny komunikat, ćwiczenie da się zamknąć, strumień zatrzymany. Test: Playwright bez fałszywego urządzenia (`permissions: []`) → komunikat o zgodzie.
2. Wyjście z ekranu w trakcie słuchania (zmiana zakładki, przejście do innego ekranu) → mikrofon wyłączony, brak wycieku interwałów. Test: Playwright, `#cwicz/graj` → `#start`, sprawdzenie `mikrofon.aktywny() === false`.
3. Pomyłka oktawowa detektora (wynik o oktawę wyżej/niżej) lub dźwięk sąsiedniej struny → w trybie „dokładnie” nie zaliczać. Test w `egzaminator-rdzen.test.js` z sygnałem o silnej drugiej harmonicznej.
4. Uszkodzone dane Akademii w profilu (`akademia.bossy` z obcymi kluczami, gwiazdki > 3) → ekran Akademii działa, rozdział 1 zawsze otwarty. Test w `akademia-rdzen.test.js`.
5. Pojedynek: zmiana gracza w trakcie odliczania / ponowne „Jeszcze raz” → punkty każdemu graczowi tylko za jego tury, nic do profilu drugiej osoby. Test w `gry-rdzen.test.js`.

---

### Task 1: Egzaminator (rdzeń) i sygnały testowe

**Files:** Create `egzaminator-rdzen.js`, `testy/egzaminator-rdzen.test.js`, `testy/sygnaly.js`.

**Interfaces:**
- Produces: `nowyStanEgzaminatora()`; `krokEgzaminatora(stan, {hz, rms, tMs}, {a4})` → `{stan, zdarzenia}` gdzie zdarzenia to `{typ:"uderzenie", tMs}`, `{typ:"nuta", midi, centy, tMs}` (raz na uderzenie), `{typ:"cisza", tMs}`; `ignoruj(stan, doMs)`; `porownaj(midiZagrane, midiCel, tryb)` → boolean (`"dokladnie"`/`"nazwa"`); `trybDla(trudnosc)`; `nowyStanStroju()` + `krokStroju(stan, centy)` → `{stan, podpowiedz:boolean}`.
- `testy/sygnaly.js`: `pomiaryZSygnalu(probki, fs, {oknoMs=80, krokMs=50})` → tablica `{hz, rms, tMs}` (przez `wykryjWysokosc`), `szarpniecie(midi, {fs, a4, centy, szum, harmoniczna2, sekundy})`, `sklej(...sygnaly)`, `cisza(fs, s)`.

- [ ] Testy (RED): każde miejsce gryfu 0–12 progów, 6 strun (78 dźwięków) szarpnięte syntetycznie → dokładnie jedno zdarzenie `nuta` z właściwym MIDI; to samo z szumem −30 dB i rozstrojeniem ±20 centów; dwa uderzenia tej samej nuty po sobie → dwa zdarzenia; cisza → brak `nuta`; dźwięk z silną 2. harmoniczną (Review Focus 3) → `porownaj(..., "dokladnie")` nie zalicza złej oktawy; `ignoruj` do 300 ms → brak zdarzeń w tym czasie; `krokStroju` po 3× +35 c → podpowiedź; `porownaj(52, 64, "nazwa") === true`, `porownaj(52, 64, "dokladnie") === false`.
- [ ] Implementacja: uderzenie = RMS ≥ 2× średnia z ostatnich 150 ms po ciszy lub zmiana mediany o ≥ 0,7 półtonu utrzymana przez 3 pomiary; nuta = mediana 3 pomiarów w oknie ≤ 150 ms, rozrzut ≤ 30 c; zaokrąglenie z `a4`.
- [ ] `npm test` zielone; commit.

### Task 2: Usługa mikrofonu i fałszywy mikrofon w testach

**Files:** Create `mikrofon.js`, `narzedzia/wav.mjs`; Modify `testy/przegladarka.mjs`, `app.js` (wyłączanie przy zmianie ekranu).

**Interfaces:**
- Produces: `mikrofon.wlacz()` → `Promise<{ok:true}|{ok:false, komunikat}>`; `mikrofon.wylacz()`; `mikrofon.aktywny()`; `mikrofon.sluchaj(fn({hz, rms, tMs}))` → odsubskrybuj; komunikaty błędów jak w stroiku (`OPISY_BLEDOW`).
- `narzedzia/wav.mjs`: `zapiszWav(sciezka, probki, fs)` (16-bit PCM mono).

- [ ] Ruling do ledgera: stroik zostaje na swoim kodzie mikrofonu (anty-cel: nie psuć stroika); `mikrofon.js` dzieli te same ustawienia; tylko jeden użytkownik mikrofonu naraz (wejście do ćwiczenia wyłącza stroik i odwrotnie, przez `widok.js` `wyjdz`).
- [ ] Test Playwright z fałszywym mikrofonem: WAV z sekwencją e¹, h, g → `mikrofon.sluchaj` dostaje pomiary bliskie 329,6 Hz itd.; wyjście z ekranu → `aktywny() === false` (Review Focus 2); kontekst bez uprawnień → komunikat (Review Focus 1).
- [ ] Commit.

### Task 3: Ćwiczenie „Zagraj nutę”

**Files:** Create `ekrany/graj.js`, `graj-rdzen.js`, `testy/graj-rdzen.test.js`; Modify `ekrany/cwicz.js` (sekcja „Graj na gitarze”, znaczek beta), `style.css`.

**Interfaces:**
- Consumes: `losujRunde` / `miejscaPoziomu` (część 1), egzaminator, mikrofon, `postep.zglosOdpowiedz({umiejetnosc, dobrze, czasMs, trudnosc, seria, zrodlo:"mikrofon"})`.
- Produces: `graj-rdzen.js`: `zadaniaGraj(trudnosc, dane, rng, waga)` (10 zadań: pokaz nuty na pięciolinii albo nazwy + struny), `ocenProbe(zadanie, zdarzenieNuta, trudnosc)` → `{dobrze, komunikat}`.
- Route `#cwicz/graj/<trudnosc>`. Zadanie zaliczone po trafieniu; zła nuta → podpowiedź (nazwa tego, co słychać) i można grać dalej, punkt tylko za trafienie przy pierwszej próbie (dalej 0 pkt, zaliczenie bez punktów). Limit czasu jak w `POZIOMY` + 50%.
- [ ] Testy rdzenia (RED→GREEN), test Playwright z WAV pasującym do zadań przez `?ziarno=` (ruling: parametr `ziarno` w adresie tylko dla testów ustala `rng`).
- [ ] Commit.

### Task 4: Echo i Ścieżka

**Files:** Create `ekrany/echo.js`, `ekrany/sciezka.js`, `melodie.js`, `testy/melodie.test.js`; Modify `ekrany/cwicz.js`.

**Interfaces:**
- Echo: aplikacja gra dźwięk (`audio.zagrajDzwiek`), `egzaminator.ignoruj` do końca dźwięku + 300 ms, uczeń powtarza; 10 prób; dźwięki z `klasySluchu(trudnosc)` w zakresie poziomu.
- Ścieżka: `melodie.js` eksportuje `MELODIE` = `[{id, tytul, poziom, nuty:[midi...]}]`: gama C-dur (I pozycja), „Wlazł kotek na płotek”, „Panie Janie”, „Oda do radości” (temat), „Kukułeczka kuka”, „Stary niedźwiedź mocno śpi”, gama G-dur (średni), gama chromatyczna (trudniejszy). Kursor na pięciolinii przesuwa się po trafieniu.
- [ ] Test `melodie.test.js`: każda melodia mieści się w zakresie gryfu 0–12 i w `maxProg` swojego poziomu przynajmniej jednym miejscem; id unikalne.
- [ ] Commit.

### Task 5: Silnik Akademii (rdzeń)

**Files:** Create `akademia-rdzen.js`, `testy/akademia-rdzen.test.js`.

**Interfaces:**
- Produces: `sprawdzLekcje(lekcja)` → lista błędów (kroki: `wyjasnienie {tekst, ilustracja}`, `pokaz {gryf|pieciolinia, animacja}`, `sprobuj {zadanie, odpowiedz}`, `test {pytania}`); `stanRozdzialow(rozdzialy, akademia)` → `[{id, otwarty, lekcjeZrobione, gwiazdki}]`; `gwiazdki(procent)`; `nastepnaLekcja(rozdzialy, akademia)`; `poprawAkademie(akademia)` (Review Focus 4).
- [ ] Testy RED→GREEN: rozdział 1 zawsze otwarty; 2 otwarty po Bossie 1 ≥ 70%; gwiazdki 69→0, 70→1, 85→2, 100→3; uszkodzone dane → czysty stan.
- [ ] Commit.

### Task 6: Ekrany Akademii i lekcji

**Files:** Create `ekrany/akademia.js`, `ekrany/lekcja.js`; Modify `index.html` (zakładka Akademia, pięć zakładek), `app.js`, `ekrany/start.js` („Kontynuuj lekcję”), `style.css`, `widok.js` (trasy `#akademia`, `#akademia/<r>/<l>`, `#akademia/<r>/boss`).

- [ ] Lekcja = kroki z paskiem postępu, przycisk „Dalej”, kroki `sprobuj` zgłaszają odpowiedzi (`zrodlo:"lekcja"`), ukończenie → `zglosUkonczenie({rodzaj:"lekcja", id})`.
- [ ] Boss = runda quizu (`uruchomQuiz` z `pytania` z puli rozdziału, poziom z profilu) → `zglosUkonczenie({rodzaj:"boss", id, wynik, maks})`, gwiazdki.
- [ ] Commit.

### Task 7: Treść: rozdziały 1–7

**Files:** Create `akademia/r1.js` … `akademia/r7.js`, `akademia/index.js`, `testy/akademia-tresc.test.js`.

- [ ] Każdy rozdział: 3–5 lekcji po 4–8 kroków + pula pytań Bossa (≥ 12). Tematy z specyfikacji 7.5. Rymowanka pustych strun (własna), kotwice 5/7/12, kształty oktaw, polowanie na nutę, kolory dźwięków.
- [ ] Test: każda lekcja przechodzi `sprawdzLekcje`; każde pytanie odwołuje się do istniejącego miejsca/nuty w `dzwieki.json`; brak form rodzajowych czasowników z listy (`-łeś`, `-łaś`).
- [ ] Commit.

### Task 8: Blitz 60 s i Pojedynek

**Files:** Create `gry-rdzen.js`, `testy/gry-rdzen.test.js`, `ekrany/blitz.js`, `ekrany/pojedynek.js`; Modify `ekrany/cwicz.js`.

**Interfaces:**
- `gry-rdzen.js`: `nowyBlitz(trudnosc, teraz)`, `krokBlitz(stan, {dobrze, tMs})` (koniec po 60 000 ms), `wynikBlitz(stan)`; `nowyPojedynek(gracze:[imie, imie], rundy=5)`, `odpowiedzPojedynek(stan, {dobrze, czasMs})`, `zwyciezca(stan)`.
- Pojedynek: punkty profilu dostaje tylko aktywny profil (gracz 1); gracz 2 jest gościem bez zapisu (ruling: brak zapisu dla gościa — dane innych dzieci nie trafiają do cudzego profilu).
- [ ] Testy RED→GREEN (Review Focus 5); rekordy Blitza w `rekordy["blitz.<trudnosc>"]`.
- [ ] Commit.

### Task 9: Spadające nuty i Rytm

**Files:** Create `ekrany/spadajace.js`, `ekrany/rytm.js`, `rytm-rdzen.js`, `testy/rytm-rdzen.test.js`; Modify `ekrany/cwicz.js`.

- [ ] Spadające nuty: `<canvas>` z pięciolinią, nuty spadają, odpowiedź przyciskami nazw albo mikrofonem; tempo rośnie co 5 trafień; 3 życia; `prefers-reduced-motion` → nuty pojawiają się bez płynnego ruchu.
- [ ] Rytm: `rytm-rdzen.js` `ocenUderzenie(tMs, taktyMs[], tolerancjaMs)` → `{trafienie, odchylenieMs}`; metronom z `audio.kliknij`, uczeń gra wskazaną nutę na raz; punkty za wysokość i czas.
- [ ] Testy rdzenia, commit.

### Task 10: Weryfikacja i publikacja

- [ ] Rozszerzyć `testy/przegladarka.mjs`: lekcja 1.1 od początku do końca, Boss 1 odblokowuje rozdział 2, Blitz kończy się po 60 s (zegar Playwright), Zagraj nutę z fałszywym mikrofonem, brak błędów konsoli/CSP.
- [ ] `npm test`, `npm run przegladarka`, `npm run publikuj`, zrzuty ekranów, commit, push.
