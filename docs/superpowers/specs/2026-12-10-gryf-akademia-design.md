# Gryf 2.0: Akademia gryfu i nut — projekt

Data: 2026-12-10, poprawiony 2026-12-11 po decyzjach właściciela. Status: zaakceptowany, w budowie.

## 1. Po co

Gryf to aplikacja nauczyciela gitary dla jego uczniów (głównie dzieci, szkoła muzyczna I stopnia).
Cel: **jak najszybciej nauczyć ucznia gryfu gitary i czytania nut**, w sposób, który wciąga
i nie jest nudny ani banalny, oraz wyglądać w pełni profesjonalnie.

Dziś aplikacja (https://colaonsdag.github.io/gryf/) ma cztery osobne quizy (słuch, nuta z pięciolinii,
nazwa z gryfu, znajdź próg) po 4 poziomy, „Poznaj gryf”, stroik i metronom. Kod jest porządny
(moduły ES bez bibliotek, PWA offline, ścisły CSP, rachunki oddzielone od widoku w plikach `*-rdzen.js`,
dobre wykrywanie wysokości dźwięku metodą McLeoda w `wysokosc.js`). Brakuje: ścieżki nauki,
wyjaśnień, połączenia modułów wspólnym postępem, pamięci o słabych miejscach, grania na prawdziwej
gitarze w ćwiczeniach i wyglądu, który motywuje.

## 2. Cele

1. **Akademia**: rozdziały krótkich, interaktywnych lekcji, które tłumaczą i uczą krok po kroku.
2. **Ćwiczenia z mikrofonem**: aplikacja słucha gitary i sprawdza, czy uczeń zagrał właściwą nutę.
3. **Wspólny silnik postępu**: każdy moduł zgłasza zdarzenia, silnik liczy **punkty**, serie, opanowanie
   każdego miejsca na gryfie i każdej nuty oraz odznaki. **Bez ocen 1–6** — liczą się tylko punkty.
4. **Gry na czas**: Blitz 60 s, Spadające nuty, Boss rozdziału, Pojedynek, Rytm z metronomem.
5. **Profesjonalny wygląd**: spójny system wizualny, realistyczny gryf, maskotka, animacje, dźwięki nagród.
6. **Postępy ucznia**: punkty, ranga, mapa gryfu, odznaki, co powtórzyć; do pokazania na lekcji i wydruku.
8. **Trzy poziomy trudności** wszędzie tam, gdzie się ćwiczy: **łatwy, średni, trudniejszy**.
   Aplikacja nie zakłada wieku, klasy ani zaawansowania ucznia — uczeń sam wybiera poziom.
7. Zachować wszystko, co działa (stroik, metronom, obecne quizy, praca offline, dostępność).

## 3. Nie-cele

- Konta, logowanie, serwer, synchronizacja. **Każdy uczeń ma własną aplikację na swoim urządzeniu.**
- Jakiekolwiek połączenie z dziennikiem nauczyciela (Mobireg) ani z urządzeniem nauczyciela.
- Oceny szkolne 1–6, tryb nauczyciela, PIN-y (decyzja właściciela z 2026-12-11).
- Dopasowanie treści do wieku, klasy czy stopnia zaawansowania ucznia.
- Analityka, śledzenie, reklamy, zewnętrzne skrypty.
- Nauka akordów, tabulatur, techniki prawej ręki (poza zakresem tej wersji).
- Utwory chronione prawem autorskim (tylko melodie ludowe i z domeny publicznej).
- Przepisywanie na framework lub silnik gier (wybrano rozbudowę obecnego kodu).

## 4. Anty-cele (porażka, nawet jeśli „działa”)

- Wygląd tani, dziecinny albo „szablonowy”; albo przeciwnie: szary i nudny jak dziś.
- Manipulacyjna grywalizacja (zawstydzanie za przerwaną serię, wymuszanie codziennych powiadomień).
- Popsuty stroik/metronom, utrata pracy offline, utrata obecnych wyników ucznia.
- Mikrofon, który „zalicza” złe nuty albo nie słyszy dobrych — to zabija zaufanie szybciej niż brak funkcji.
- Kolor jako jedyny nośnik informacji (dzieci z zaburzeniami widzenia barw).

## 5. Ograniczenia

- Hosting: GitHub Pages, statyczne pliki z gałęzi głównej, **bez kroku budowania**.
- CSP `default-src 'self'`: brak zewnętrznych czcionek/skryptów/obrazów, brak `<style>` i atrybutów
  `style` w HTML (styl ustawiany przez CSSOM z JS jest dozwolony). Czcionki trzymane w repozytorium.
- Urządzenia: głównie telefony dzieci (Android, iPhone, także słabsze), dalej tablety i komputery.
- Dane tylko lokalnie. Safari może usunąć dane nieużywanej strony po ~7 dniach, jeśli nie jest
  zainstalowana na ekranie głównym → zachęta do instalacji, `navigator.storage.persist()`,
  kopia postępu do pliku.
- Język: polski, polskie nazewnictwo dźwięków (c d e f g a h, cis/des, b).
- Zapis gitarowy: nuty zapisane oktawę wyżej niż brzmią (dane już to uwzględniają).

## 6. Wybrane podejście

Rozważone:
- **A. Rozbudowa obecnego kodu** (czysty JS, moduły ES, bez bibliotek) — **wybrane przez właściciela**.
  Zachowuje działający kod, offline i lekkość; koszt: więcej własnych drobnych narzędzi.
- B. Przepisanie na framework (Svelte/Preact + TS + Vite): wygodniej przy wielu ekranach,
  ale przepisanie wszystkiego, krok budowania, zależności, okres regresji.
- C. Silnik gier (PixiJS/Phaser) jako baza: świetny do gier, słaby do lekcji i dostępności, ciężki.
  Z niego bierzemy tylko pomysł: gra „Spadające nuty” rysowana na własnym `<canvas>`.

Narzędzia deweloperskie (nie trafiają do aplikacji): `package.json` tylko dla testów
(`node --test`), testy przeglądarkowe Playwright, ewentualnie formatowanie. Aplikacja dalej działa
po prostu z plików.

## 7. Architektura

### 7.1 Warstwy

```
widoki (ekrany, komponenty SVG/canvas)  ──zgłaszają zdarzenia──▶  silnik postępu (czysty)
          ▲                                                           │
          └────────── subskrypcja stanu (profil, punkty, opanowanie) ◀────┘
usługi: audio (synteza), mikrofon (wspólny strumień), egzaminator (nuta z mikrofonu), magazyn
```

- **Czyste rdzenie** (`*-rdzen.js`): bez DOM, bez `Date.now()`/`Math.random()` wewnątrz —
  czas i losowość przekazywane parametrem. Każdy ma testy `node:test`.
- **Szyna zdarzeń** (`zdarzenia.js`): `zglos({typ, umiejetnosc, dobrze, czasMs, zrodlo, ...})`.
  Wszystkie moduły (quizy, lekcje, gry, mikrofon) zgłaszają odpowiedzi tak samo.
- **Magazyn** (`magazyn.js`): jeden wersjonowany dokument profilu w `localStorage`,
  migracje schematu, odporność na zepsute dane (jak dzisiejszy `pamiec.js`).
  Migracja obecnych kluczy `gryf.wyniki`, `gryf.czas`, `gryf.metronom` — nic nie ginie.
- **Router**: zakładki w adresie jak dziś (`#start`, `#akademia/r2/l3`, `#cwicz/blitz`, ...).
- **Service worker**: lista plików rozszerzona o nowe moduły, czcionki i grafiki; wersjonowanie cache.

### 7.2 Profil i postęp (silnik)

- **Profile**: kilka profili na jednym urządzeniu (np. rodzeństwo), bez haseł i PIN-ów — imię + kolor
  awatara. Przy pierwszym uruchomieniu powstaje jeden profil; kolejne można dodać w Postępach.
- **Umiejętności** (klucze opanowania):
  - `miejsce:S-P` — 78 miejsc gryfu (6 strun × progi 0–12),
  - `nuta:POZ:ZNAK` — nuty na pięciolinii (pozycja + krzyżyk/bemol),
  - `sluch:KLASA` — rozpoznawanie dźwięku ze słuchu,
  - `gra:MIDI` — zagranie dźwięku na gitarze (mikrofon).
- **Powtórki (Leitner)**: każda umiejętność ma pudełko 0–5. Dobra odpowiedź → pudełko wyżej,
  zła → pudełko 1. Termin kolejnej powtórki: 0 / 1 / 2 / 4 / 8 / 16 dni. Szybka odpowiedź liczy się
  pełniej niż wolna (próg zależny od rodzaju zadania). Opanowanie % = funkcja pudełka i ostatnich
  wyników. Pytania w quizach i ćwiczeniach losowane z wagą: zaległe i słabe częściej.
- **Punkty**: za dobre odpowiedzi, mnożnik poziomu trudności (łatwy ×1, średni ×2, trudniejszy ×3),
  mnożnik serii trafień (x2 od 5 z rzędu, x3 od 10), bonus za szybkość, nagrody za ukończone lekcje
  i bossy. Rangi według łącznej liczby punktów (Adept → Grajek → Muzyk → Mistrz gryfu → Wirtuoz).
- **Trzy poziomy trudności** (wspólne dla quizów, gier i bossów):
  - *łatwy*: I pozycja (progi 0–3), dźwięki bez znaków, kolory dźwięków włączone, 20 s na odpowiedź;
  - *średni*: progi 0–5, z krzyżykami i bemolami, kolory przygaszone, 10 s;
  - *trudniejszy*: cały gryf do XII progu, bez kolorów, 5 s.
- **Cel dnia** (domyślnie 100 punktów) i **seria dni**. Jeden „dzień ochronny” na tydzień, żeby seria
  nie przepadała za jedną przerwę. Bez zawstydzania; przerwana seria to neutralny komunikat.
- **Zadanie dnia**: krótki zestaw z zaległych powtórek + jedno nowe wyzwanie.
- **Odznaki**: lista w danych (np. „Puste struny”, „Zdobywca 5. progu”, „Bez pomyłki”,
  „Seria 7 dni”, „Ucho absolutne?” za słuch, „Pierwsza melodia” za mikrofon).
- **Mapa podboju gryfu**: gryf zabarwiony według opanowania każdego miejsca; ta sama mapa
  dla pięciolinii.

### 7.3 Punkty zamiast ocen

- **Bez ocen 1–6 i bez trybu nauczyciela.** Uczeń zbiera punkty, rangi, odznaki i gwiazdki bossów.
- **Boss rozdziału**: test na czas; zaliczenie ≥ 70% dobrych odpowiedzi odblokowuje następny rozdział.
  Gwiazdki (1–3 za ≥70 / ≥85 / ≥95%) to nagroda w grze, nie ocena.
- **Postępy ucznia** (ekran): punkty i ranga, seria dni, mapa gryfu, mapa pięciolinii, odznaki,
  lista do powtórki, czas nauki w tygodniu; widok do druku (`window.print()`), żeby pokazać na lekcji.
- **Kopia postępu**: eksport do pliku `.json` i import przy zmianie telefonu (z kontrolą poprawności pliku).

### 7.4 Mikrofon i egzaminator

- `mikrofon.js`: jeden wspólny strumień `getUserMedia` (bez AGC, bez tłumienia szumów, jak w stroiku),
  wydzielony ze `stroik.js`, używany przez stroik, ćwiczenia i gry.
- `egzaminator-rdzen.js` (czysty, testowany): wejście — kolejne pomiary (Hz albo `null`, czas,
  głośność); wyjście — zdarzenia „uderzenie”, „nuta stabilna: MIDI, centy”, „cisza”.
  - wykrycie uderzenia: skok głośności (RMS) po ciszy lub zmiana dźwięku,
  - stabilność: mediana z ≥3 kolejnych pomiarów w oknie ~150 ms, rozrzut ≤ 30 centów,
  - porównanie: zaokrąglenie do najbliższego półtonu z uwzględnieniem ustawienia a¹ ze stroika,
  - tryby: **dokładnie** (ta sama wysokość z oktawą) i **nazwa** (dowolna oktawa),
  - ochrona przed „echem”: gdy aplikacja sama gra dźwięk, wynik mikrofonu jest ignorowany
    do ~300 ms po wybrzmieniu; zalecane słuchawki w trybie Echo,
  - gdy gitara jest stale rozstrojona (>30 centów w jedną stronę) — podpowiedź „nastrój gitarę” z linkiem do stroika.
- Uwaga dydaktyczna: z dźwięku nie da się poznać struny. Ćwiczenia „zagraj na strunie X” sprawdzają
  wysokość; struna jest częścią polecenia, nie kontroli.
- Ćwiczenia: **Zagraj tę nutę** (pięciolinia lub nazwa), **Echo** (aplikacja gra, uczeń powtarza),
  **Ścieżka** (gama / melodia nuta po nucie, kursor przesuwa się po trafieniu).
- Jakość: zestaw sygnałów testowych generowanych w testach (szarpana struna Karplus–Strong z `struna.js`,
  z alikwotami, szumem, rozstrojeniem i oktawowymi pomyłkami) do sprawdzenia trafności egzaminatora.
  Właściciel nie dostarcza nagrań (decyzja z 2026-12-11).

### 7.5 Akademia (treść)

Lekcje opisane danymi (`akademia/*.js`): kroki typu *wyjaśnienie* (tekst + ilustracja/animacja),
*pokaz* (animacja na gryfie/pięciolinii), *spróbuj* (interakcja z natychmiastową odpowiedzią),
*mini-test*. Rozdział kończy **Boss** (test na czas → punkty i gwiazdki). Kolejny rozdział odblokowuje
zaliczony Boss (≥ 70%).

Rozdziały (treść pisana przez budującego po polsku, do przejrzenia przez nauczyciela):
1. Gitara z bliska: struny, ich numery, progi, siodełko, jak liczyć progi.
2. Puste struny: E A D G H E (z rymowanką), brzmienie, zapis na pięciolinii.
3. Pięciolinia: linie i pola, klucz wiolinowy, dlaczego gitara brzmi oktawę niżej, linie dodane.
4. Półton i cały ton, krzyżyk, bemol, kasownik, dźwięki enharmoniczne (fis = ges).
5. Kotwice: 5., 7. i 12. próg; jak wyznaczać nuty od najbliższej kotwicy.
6. Oktawy: kształty oktaw na gryfie, „polowanie na jedną nutę”.
7. I pozycja i gama C-dur: czytanie i granie z mikrofonem, pierwsza melodia.

Metody wplecione w treść: kotwice, kształty oktaw, polowanie na nutę, rymowanki (własne),
**kolory dźwięków** (stały kolor każdej nazwy na pięciolinii, gryfie i przyciskach; zawsze razem
z literą; na wyższych poziomach kolory bledną), powtórki rozłożone w czasie.

### 7.6 Ćwiczenia i gry

- **Quizy** (obecne 4 rodzaje) zostają, przeniesione na nowy wygląd, silnik postępu i 3 poziomy trudności
  (zastępują dawne 4 poziomy i osobny wybór czasu); losowanie ważone opanowaniem.
- **Blitz 60 s**: jak najwięcej dobrych odpowiedzi w minutę, mnożnik serii, rekordy.
- **Spadające nuty** (canvas): nuty spadają na pięciolinii; uczeń gra je na gitarze (mikrofon)
  albo stuka nazwę; tempo rośnie; 3 życia.
- **Boss rozdziału**: mieszanka zadań rozdziału na czas → punkty i gwiazdki.
- **Pojedynek**: dwoje graczy na jednym urządzeniu na zmianę (lub podzielony ekran na tablecie).
- **Rytm**: metronom gra, uczeń gra wskazaną nutę na raz; punkty za trafienie w czas i wysokość.

### 7.7 Wygląd

- **System wizualny** w `style.css` (zmienne CSS): kolory, typografia, odstępy, zaokrąglenia,
  cienie, czasy animacji. Jasny motyw domyślny, ciemny motyw „Scena”; zgodny z ustawieniem systemu
  z możliwością przełączenia.
- Kierunek: ciepłe, „instrumentalne” materiały (drewno, kość, metal strun) + żywe akcenty
  i kolory dźwięków; czysta, nowoczesna typografia; dużo przestrzeni; duże cele dotyku.
- **Czcionki** (licencja OFL, pliki w repo, `woff2`): czytelna zaokrąglona do tekstu i wyrazista
  do nagłówków i liczb — wybór budującego (propozycja: Nunito + Fredoka).
- **Gryf** (SVG): podstrunnica z fakturą drewna (gradienty), metalowe progi, perłowe znaczniki,
  nawijane struny basowe, drganie struny i rozbłysk po trafieniu.
- **Maskotka „Gryfek”** (gryf — stworzenie z mitologii, gra słów z nazwą): ilustracja SVG
  w kilku stanach (radość, zachęta, podpowiedź, świętowanie). Rysowana w SVG w kodzie;
  Canva opcjonalnie do grafik promocyjnych/ikony, jeśli łącznik będzie działał.
- **Ruch**: przejścia ekranów, sprężyste przyciski, licznik punktów, konfetti przy rekordach
  i awansach; wszystko wyłączane przy `prefers-reduced-motion`.
- **Dźwięki interfejsu**: syntezowane w Web Audio (bez plików): trafienie, błąd, seria, awans;
  osobny wyłącznik.
- **Nawigacja**: telefon — dolny pasek: Start, Akademia, Ćwicz, Narzędzia (stroik, metronom),
  Postępy. Komputer/tablet — boczna kolumna. Ekran **Start** (pulpit): powitanie z maskotką,
  cel dnia, seria, zadanie dnia, „kontynuuj lekcję”, miniatura mapy gryfu, ranga i punkty.
- Nowa ikona aplikacji i ekran powitalny w spójnym stylu.

### 7.8 Dostępność i wydajność

- Zachowanie obecnej obsługi klawiaturą i ARIA; kontrast WCAG AA; kolor nigdy sam.
- Budżet: pierwsze ładowanie ≤ ~600 KB (z czcionkami), płynne 60 kl./s animacji na średnim telefonie.

## 8. Etapy dostarczania

Każdy etap kończy się działającą aplikacją i osobną zmianą do scalenia (pull request).

| Etap | Zakres |
|---|---|
| 0. Fundament | testy istniejących rdzeni, magazyn + migracja, szyna zdarzeń, silnik postępu (rdzeń + testy), system wizualny, nowa nawigacja i router |
| 1. Wygląd | nowy wygląd wszystkich istniejących ekranów, nowy gryf, maskotka, animacje, dźwięki UI, ikona |
| 2. Postęp | punkty, powtórki, mapa gryfu, odznaki, cel i seria, pulpit Start, Postępy, profile, kopia do pliku |
| 3. Mikrofon | wspólny mikrofon, egzaminator, Zagraj nutę, Echo, Ścieżka |
| 4. Akademia | silnik lekcji + 7 rozdziałów + Bossy z gwiazdkami |
| 5. Gry | Blitz, Spadające nuty, Pojedynek, Rytm |

## 9. Decyzje podjęte przez budującego (do sprawdzenia przez właściciela)

- Decyzje właściciela z 2026-12-11: bez ocen 1–6 (tylko punkty), bez trybu nauczyciela i PIN-ów,
  trzy poziomy trudności (łatwy, średni, trudniejszy), bez dopasowania do wieku/klasy,
  kilka profili na jednym urządzeniu, bez nagrań od właściciela.
- Kopia postępu do pliku z kontrolą poprawności.
- Maskotka „Gryfek”, rysowana w SVG.
- Dolny pasek nawigacji z pięcioma sekcjami.
- Kolory dźwięków jako pomoc wygaszana na wyższych poziomach.
- Publikacja: praca na gałęzi roboczej; do gałęzi głównej (czyli do uczniów) trafia tylko etap
  w całości gotowy i przetestowany. Żadnych „wkrótce” i pustych sekcji w aplikacji uczniów.
- Mikrofon strojony pod gitary klasyczne (struny nylonowe); ćwiczenia z mikrofonem oznaczone „beta”,
  dopóki nie zostaną sprawdzone na prawdziwych gitarach.
- `sw.js` ma nagłówek „Wygenerowane przez app.publikuj”, a generatora nie ma w tym repozytorium.
  Jeśli właściciel go nie wskaże, w repozytorium powstanie własny skrypt deweloperski
  (`narzedzia/publikuj.mjs`), który generuje listę plików i skrót wersji w `sw.js`.

## 10. Pozostawione budującemu

Dokładne wartości punktów i progów rang, krzywe trudności gier, kolory i czcionki w ramach kierunku
z 7.7, treść lekcji (do przeglądu przez nauczyciela), podział plików, szczegóły animacji.
