# Rejestr zwrotów i reklamacji (wersja 1)

Aplikacja w przeglądarce do prowadzenia dwóch rejestrów: zwrotów (`ZW`) i reklamacji (`RK`) dla sklepu z oświetleniem. Bez serwera, bez logowania i bez frameworków. Dane są zapisywane lokalnie w przeglądarce (IndexedDB). Pełna specyfikacja: `SPEC.md`.

Stan: **Etap 4** (Etapy 1–3 plus: pulpit ze statystykami, kopia zapasowa JSON z eksportem i importem, usuwanie wszystkich danych, prośba o trwały zapis i ostrzeżenia o braku miejsca).

## Testy

Funkcje czyste (terminy, walidatory, kwoty, numeracja, router) testuje prosty runner bez bibliotek: uruchom serwer i otwórz `http://localhost:8000/tests/tests.html`. Tytuł karty pokazuje `PASS (n)` lub `FAIL (n)`.

## Uruchomienie lokalnie

Aplikacja używa modułów ES, więc nie działa po dwukliku w `index.html` (przeglądarka blokuje moduły z `file://`). Uruchom prosty serwer statyczny w tym folderze:

```
python3 -m http.server 8000
```

albo `npx serve`, a potem otwórz `http://localhost:8000`.

**Ważne:** dane są przypisane do adresu strony. `http://localhost:8000` i `http://localhost:8080` to dwa osobne magazyny danych, więc zawsze używaj tego samego portu. Czyszczenie danych witryn w przeglądarce usuwa też rejestr. Dlatego regularnie pobieraj kopię zapasową (Ustawienia → Kopia zapasowa).

## Kopia zapasowa

- **Eksport** zapisuje plik `rejestr-kopia-RRRR-MM-DD-GGMM.json`: sprawy, historię, notatki, zdjęcia (opcjonalnie), liczniki numeracji i ustawienia.
- **Numery rachunków klientów są domyślnie pomijane** w pliku. Dołączysz je zaznaczając opcję przy eksporcie, ale taki plik jest wrażliwy.
- **Import zastępuje wszystkie obecne dane** (po potwierdzeniu, z podsumowaniem pliku). Plik jest najpierw sprawdzany: obcy plik, uszkodzony JSON, nowszy schemat lub powtórzone numery kończą się komunikatem i nie zmieniają niczego. Przy imporcie liczniki numeracji nigdy nie spadają poniżej największego użytego numeru.
- Plik ze zdjęciami może być duży (kilkaset KB na zdjęcie).

## Struktura

```
index.html
css/styles.css
js/
  main.js        start, renderowanie widoków
  router.js      routing na hashu (#/zwroty, #/sprawa/<id> ...)
  db.js          IndexedDB: otwarcie, migracje, transakcje
  repo.js        operacje na sprawach i ustawieniach
  models.js      statusy, powody, rodzaje decyzji, listy
  numbering.js   numeracja ZW/RRRR/NNNN i RK/RRRR/NNNN (w transakcji)
  deadlines.js   terminy (czyste funkcje)
  validators.js  e-mail, telefon, kod pocztowy, rachunek NRB (ostrzeżenia)
  stats.js       statystyki pulpitu (czyste funkcje)
  backup.js      budowa pliku kopii, walidacja i import
  storage.js     trwały zapis (persist) i miejsce w przeglądarce
  filterState.js stan filtrów listy (pulpit otwiera listę z filtrem)
  filters.js     wyszukiwanie, filtry i sortowanie listy (czyste funkcje)
  images.js      kompresja zdjęć (canvas, maks. 1600 px, JPEG 0,8)
  format.js      daty, kwoty (grosze), identyfikatory, normalizacja tekstu
  strings.js     wszystkie teksty interfejsu
  ui/            widoki: pulpit, lista, formularz, karta sprawy, ustawienia
```

## Dostępność i obsługa błędów

- Link „Przejdź do treści”, widoczne ognisko, etykiety pól, role/aria dla komunikatów; kontrola axe-core bez naruszeń.
- Na telefonie lista spraw wyświetla się jako karty; tabele z przewijaniem są dostępne z klawiatury.
- Przy braku IndexedDB (np. tryb prywatny w niektórych przeglądarkach) aplikacja pokazuje komunikat; nieoczekiwane błędy są zgłaszane w komunikacie.
- Zawartość strony chroni Content-Security-Policy (brak zewnętrznych zasobów).
