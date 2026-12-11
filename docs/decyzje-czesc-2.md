# Gryf, część 2: decyzje podjęte w trakcie budowy

Część 2 to mikrofon, Akademia i gry. Poniżej są wszystkie decyzje, które podjąłem bez pytania, w kolejności ich podejmowania. Przy każdej jest informacja, co tracimy, jeśli okaże się zła. Każdą można zmienić.

## Decyzje

1. **Plan części 2 zrealizowany bez osobnego zatwierdzania.** Kazałeś budować wszystko i „zacząć działać”. *Jeśli źle:* poprawki w szczegółach.
2. **Stroik ma osobny kod mikrofonu.** Nie ruszałem sprawdzonego stroika. *Jeśli źle:* dwa podobne fragmenty kodu do utrzymania.
3. **Każda zmiana ekranu wyłącza mikrofon ćwiczeń.** Jedna reguła zamiast pilnowania każdego ekranu z osobna. *Jeśli źle:* przy wejściu na ekran mikrofon włącza się od nowa.
4. **„Zagraj nutę”: po pomyłce aplikacja zawsze mówi, co słychać i czego szukamy** („Słychać d. Szukamy e.”), na każdym poziomie. *Jeśli źle:* na poziomie średnim i trudniejszym druga próba jest łatwiejsza.
5. **Test przeglądarkowy „Zagraj nutę” używa nagranej gamy,** a dokładne punktowanie sprawdzają testy logiki. *Jeśli źle:* test w przeglądarce nie dowodzi trafienia za pierwszym razem.
6. **Ścieżka ma tylko melodie, których zapis jest pewny:** gama C i G, „Wlazł kotek”, „Ah vous dirai-je maman”, „Panie Janie”, „Oda do radości” (3 wersje), gama chromatyczna. Usunąłem „Kukułeczkę” i „Starego niedźwiedzia”, bo źle zapisana melodia ludowa uczyłaby błędu. *Jeśli źle:* mniej melodii; brakujące można dopisać.
7. **Echo działa jak „Zagraj nutę”, tylko nuta jest ukryta.** Czas liczy się dopiero po wybrzmieniu dźwięku, a mikrofon nie słucha do 0,3 s po nim.
8. **Boss to pytania na czas z lekcji danego rozdziału,** a nie zwykły quiz, bo rozdział 1 (struny, progi) nie ma pytań o nazwy nut. *Jeśli źle:* Boss wygląda trochę inaczej niż quizy.
9. **Czas na pytanie w Bossie:** limit poziomu, podwojony przy pytaniach z tekstem do przeczytania. Przy pytaniach ze słuchu czas rusza po 1,2 s. *Jeśli źle:* Boss na poziomie trudniejszym jest nieco łatwiejszy.
10. **Bossa można wyzwać bez przerabiania lekcji rozdziału.** Silniejszy uczeń może „zdać” rozdział od razu. Ekran Start i tak proponuje najpierw lekcje. *Jeśli źle:* uczeń może pominąć wyjaśnienia.
11. **Testy lekcji i Bossa napisałem po zbudowaniu ekranów.** Sprawdziłem, że wychwytują celowo wprowadzony błąd. *Jeśli źle:* słabszy dowód niż test pisany przed kodem.
12. **Rozdziały 4–6 mają przyciski z krzyżykami i bemolami (12 dźwięków), a rozdział 7 (gama C-dur) tylko 7 przycisków.** *Jeśli źle:* po rozdziale 4 zmienia się liczba przycisków.
13. **Automatyczne sprawdzanie treści lekcji:** podpisy nut na rysunkach gryfu i odnośniki. Wykryło prawdziwy błąd (podpis e¹).
14. **Blitz: zła odpowiedź zabiera 2 sekundy,** żeby nie opłacało się klikać na oślep. Tego nie było w planie. *Jeśli źle:* wolniejszy uczeń kończy szybciej.
15. **Blitz i Pojedynek pytają o nuty z pięciolinii i z gryfu, ze stałym zestawem przycisków.** Układ się nie zmienia, więc liczy się szybkość. *Jeśli źle:* w grach nie ma pytań ze słuchu.
16. **Pojedynek:** 10 punktów za dobrą odpowiedź plus do 10 za szybkość. Przy remisie wygrywa więcej dobrych odpowiedzi, potem krótszy łączny czas.
17. **Zegar Blitza zatrzymuje się, gdy aplikacja jest schowana.** Telefon od mamy nie zjada minuty.
18. **„Spadające nuty” to „Nuty w locie”: nuty lecą poziomo do klucza.** Gdyby spadały, zmieniałaby się ich wysokość na pięciolinii, czyli sam dźwięk. *Jeśli źle:* inna nazwa niż w planie.
19. **„Nuty w locie”: zła odpowiedź przybliża nutę o 15% drogi do klucza, a życie traci się dopiero, gdy nuta ucieknie.** Mniej frustruje dzieci. *Jeśli źle:* na poziomie łatwym zgadywanie po kolei bywa opłacalne.
20. **Rytm z mikrofonem liczy uderzenie tylko wtedy, gdy po nim brzmi czysta nuta,** i odejmuje 60 ms opóźnienia mikrofonu. Dzięki temu kliknięcia metronomu nie liczą się jako gra. *Jeśli źle:* bez słuchawek, przy cichej grze, część uderzeń może przepaść.
21. **Dodatkowy tryb „Stukaj w rytm”** (bez mikrofonu, stukanie w ekran albo spacją). Działa na każdym urządzeniu. *Jeśli źle:* jeden ekran więcej, spoza planu.
22. **Test Rytmu stuka, gdy zapala się światło taktu,** bo w testach nie da się sterować zegarem dźwięku. *Jeśli źle:* test nie sprawdza zgrania z samym dźwiękiem kliknięć.
23. **Sekcja „Rekordy gier” w Postępach.** Rekordy gier były zapisywane, ale nigdzie ich nie było widać. *Jeśli źle:* dłuższa strona Postępów.
24. **Test, że żaden ekran nie pokazuje napisów „null”, „undefined” ani „NaN”.** Ten błąd zdarzył się trzy razy.
25. **Test „Nut w locie” ze stałym losowaniem.** Bez tego wynik testu bywał przypadkowy. *Jeśli źle:* test sprawdza jedną kolejność nut.
26. **Uwagi recenzenta o błędach językowych i nazwach nut potraktowałem jako ważne i poprawiłem:**
    - „0 z 4 lekcji” (wcześniej „0 z 4 lekcje”);
    - odmiana „nuta/nuty/nut” i „punkt/punkty/punktów”;
    - nazwy nut H i e w lekcjach 3 i 5;
    - opis melodii „Oda do radości wysoko”.

    Chciałeś profesjonalnego wyglądu, a złe nazwy nut uczyłyby błędu.
27. **Tego recenzent nie oceniał, więc zostawiam do Twojego sprawdzenia:**
    - muzyczną poprawność wszystkich lekcji (sprawdzał wyrywkowo);
    - wygląd (ja sprawdzałem go na zrzutach ekranu);
    - rozpoznawanie dźwięków na prawdziwej gitarze (wersja beta).

## Poprawione po niezależnym przeglądzie kodu

- Mikrofon nie zostaje już włączony, gdy uczeń zamknie ćwiczenie w trakcie jego uruchamiania albo stuknie dwa razy.
- Rytm i „Nuty w locie” przy schowaniu aplikacji albo utracie mikrofonu przerywają rundę z komunikatem. Metronom cichnie, a wynik nie jest zapisywany.
- Ścieżka nie pojawia się już na innym ekranie, jeśli uczeń odpowie na pytanie o mikrofon po wyjściu z niej.
- Mikrofon pomija dźwięki aplikacji („dobrze”/„źle”), więc nie bierze ich za grę ucznia.

## Odłożone drobiazgi (nie wpływają na naukę, do decyzji)

- W uszkodzonym zapisie postępów gwiazdki Bossa mogą się nie zgadzać z procentem.
- „Zagraj nutę” zapisuje opanowanie miejsca na gryfie, a nie samego dźwięku. Rytm liczy nutę zagraną spóźnioną jako błędną nutę, a nie jako błąd rytmu.
- Pasek postępu w Rytmie jest przerysowywany w każdej klatce, co może obciążać słabe telefony.
- Dostępność: pole „Stuk” reaguje tylko na dotyk, nie na Enter. Opisy gwiazdek w Postępach nie zawsze są odczytywane przez czytniki ekranu.
- Punkty za szybkość:
  - „Nuty w locie” zawsze dają premię za szybkość;
  - w Echu ta premia jest praktycznie nieosiągalna;
  - gry prawie nie zwiększają „czasu nauki” w Postępach.
