# Gryf: naprawy po zgłoszeniach rodziców („coś się nie otwiera”)

Grudzień 2026. Testy całej aplikacji na różnych telefonach i naprawa tylko tego, co nie działało.
Wygląd, treść i funkcje bez zmian.

## Co było zepsute

1. **Na starszych telefonach aplikacja w ogóle się nie otwierała (pusty ekran).**
   - Dotyczyło iPhone'ów z iOS 13.4–15.3 i Androidów z przeglądarką lub WebView Chrome 80–97.
   - Kod korzystał z funkcji przeglądarki, których tam nie ma, np. `replaceChildren` (dopiero iOS 14) i `structuredClone` (dopiero iOS 15.4).
   - Na iOS 14–15.3 aplikacja się otwierała, ale wywracała się przy pierwszej odpowiedzi w quizie albo przy oknie powitania.
   - Okna `<dialog>` działają na iPhonie dopiero od iOS 15.4.
   - Na iOS 13 nie działało też „Wczytaj kopię” (`Blob.text` jest dopiero od iOS 14).
   - **Naprawa:** plik `zgodnosc.js`, wczytywany jako pierwszy. Dokłada brakujące funkcje tylko tam, gdzie ich brakuje. Okno dialogowe w `ui.js` ma zastępstwo o tym samym wyglądzie.
2. **Dolna nawigacja chowała się pod paskiem Safari** na iPhonach przed iOS 15.4 (i w starszym Chrome na Androidzie).
   - Wysokość aplikacji miała zapas `100vh`, a to w Safari sięga pod pasek narzędzi.
   - **Naprawa:** zapas `100%`. Nowe przeglądarki dalej używają `100dvh`, więc u nich nic się nie zmienia.
3. **W aplikacji na Androida (gryf.apk) przycisk „Zapisz kopię” nic nie robił.**
   - Wbudowana przeglądarka aplikacji nie pobiera plików z linków.
   - Mimo to pokazywał się napis „Kopia zapisana”.
   - **Naprawa:** wtyczka aplikacji `android/app/src/main/java/io/github/colaonsdag/gryf/GryfPliki.java`. Android 10+ zapisuje plik prosto do „Pobranych”. Android 8–9 otwiera systemowe okno „Zapisz”. Napis pojawia się dopiero po zapisie. Podwójne stuknięcie zapisuje tylko raz.
   - Na Androidzie 8–9 napis brzmi dalej „Plik jest w pobranych”, choć uczeń sam wybiera miejsce zapisu (zmiana treści: do decyzji).
4. **Drobne zapasy CSS dla starszych telefonów:**
   - `inset` rozpisany na `top/right/bottom/left`, bo `inset` działa dopiero od iOS 14.5;
   - kółka metronomu bez `aspect-ratio` (przed iOS 15) zamieniały się w kreski, teraz trzymają kształt.

## Co sprawdzono i działa

- Testy logiki (`npm test`) i pełny test w przeglądarce (`npm run przegladarka`): wszystkie ekrany, quizy, Akademia, gry, mikrofon, kopia.
- Ten sam pełny test na udawanym starszym telefonie (`npm run przegladarka:stary`). Przed naprawą nie przechodził żaden test, po naprawie przechodzą wszystkie.
- Jeden ekran bez przewijania na 5 rozmiarach (`npm run ekrany`).
- Praca bez internetu i aktualizacja do nowej wersji, na adresie z podfolderem jak na GitHub Pages (`npm run offline`).
- Losowe stukanie po całej aplikacji na 4 urządzeniach, także w poziomie (`npm run klikanie`).
- Zgodność kodu ze starszymi przeglądarkami (`npm run zgodnosc`, także w automacie na GitHubie).
- Opublikowana strona (przed naprawą): wszystkie 79 plików z listy pamięci telefonu były na serwerze i zgadzały się z repozytorium. Po naprawie lista ma 80 plików (doszedł `zgodnosc.js`).
- Plik gryf.apk v1.5:
  - podpis Gryfa, Android 8.0+, uprawnienia: internet i mikrofon;
  - spakowane pliki strony zgadzają się z repozytorium.

## Granice (czego nie da się naprawić w kodzie strony)

- **iPhone 5s, 6 i 6 Plus (najwyżej iOS 12.5)** nie uruchomią aplikacji: ich Safari nie rozumie składni nowoczesnego JavaScriptu.
- **iOS 13.4–14.4 i Chrome 80–83:** aplikacja działa, ale odstępy między niektórymi przyciskami są mniejsze (brak `gap` we flexboksie). Na telefonach sprzed iOS 16.2 / Chrome 111 nie ma też niektórych cieni. To kosmetyka, nie wpływa na działanie.
- **iPhone przed iOS 16.4 z włączonym przełącznikiem wyciszenia** nie gra dźwięków ze strony (zasada Apple). Trzeba wyłączyć tryb cichy.
- **Kopia na iPhonie:** postępy w Safari i w ikonie na ekranie początkowym to dwa osobne zapisy (zasada Apple).
- **Okno zastępcze na iOS przed 15.4** nie zatrzymuje fokusu w środku (klawisz Tab i VoiceOver mogą wyjść poza okno).
- **Prawdziwe Safari (WebKit)** nie jest dostępne w środowisku testowym. iPhone'a symuluje Chromium z zabranymi funkcjami, według danych MDN o zgodności. Ostateczne potwierdzenie daje próba na prawdziwym iPhonie.

## Po publikacji

Telefon, który ma już Gryfa w pamięci, pobiera nową wersję przy następnym otwarciu. Używa jej dopiero po **całkowitym zamknięciu i ponownym otwarciu** aplikacji albo karty. Na starszym iPhonie, gdzie był pusty ekran, wystarczy zamknąć i otworzyć Gryfa dwa razy.
