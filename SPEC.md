# SPEC: Rejestr zwrotów i reklamacji (e-commerce: lampy i oświetlenie)

Wersja dokumentu: 1.0 · Data: 2026-11-28 · Język interfejsu: polski

## 1. Cel i kontekst

Prosta aplikacja przeglądarkowa dla sklepu internetowego sprzedającego lampy i oświetlenie. Służy do prowadzenia dwóch osobnych rejestrów: **zwrotów** (odstąpienie od umowy) i **reklamacji** (wada towaru), z pilnowaniem terminów, historią statusów, danymi o produkcie oświetleniowym i zdjęciami wad.

Użytkownik: jedna osoba (lub kilka osób na jednym komputerze) obsługująca zgłoszenia. Brak kont i logowania.

## 2. Założenia i ograniczenia (twarde)

- Aplikacja działa w przeglądarce, **bez serwera i bez logowania**.
- Dane zapisywane **lokalnie w przeglądarce** (IndexedDB), bez wysyłania gdziekolwiek.
- **Bez frameworków** i bibliotek: czysty HTML, CSS, JavaScript (ES modules). Bez kroku budowania, bez npm w runtime, bez zasobów z CDN (działa offline).
- Interfejs **po polsku** (etykiety, komunikaty, błędy, daty `dd.mm.rrrr`, kwoty w formacie `pl-PL`, waluta PLN).
- Deploy w przyszłości: v1 uruchamiana lokalnie przez prosty serwer statyczny (`python -m http.server` lub `npx serve`). Kod ma być statyczny i gotowy do wrzucenia na dowolny hosting plików.
- Struktura: wiele plików (`index.html` + `css/` + `js/`).

## 3. Decyzje z wywiadu

| Obszar | Decyzja |
|---|---|
| Model | **Dwa osobne rejestry**: Zwroty (`ZW`) i Reklamacje (`RK`), osobne zakładki, formularze i ścieżki statusów |
| Statusy | Rozbudowana ścieżka (sekcja 6) |
| Dane produktu | Nazwa + SKU + numer zamówienia, powód/rodzaj wady (lista), parametry oświetlenia, zdjęcia wad |
| Dane klienta | Imię i nazwisko, e-mail, telefon, adres wysyłki zwrotnej, numer rachunku do zwrotu środków |
| Terminy | Automatyczne liczenie terminu + kolorowe ostrzeżenia |
| Rozstrzygnięcie | Rodzaj decyzji, kwota zwrotu i koszty dla firmy, stan zwróconego towaru, notatki i historia zmian statusu |
| Widoki | Wyszukiwanie/filtry/sortowanie listy, prosty pulpit ze statystykami |
| Magazyn danych | IndexedDB |
| Kopia zapasowa | Eksport/import JSON; **numery rachunków wyłączone z eksportu domyślnie** |
| Numeracja | Automatyczna, prefiks per rejestr i licznik per rok: `ZW/2026/0001`, `RK/2026/0001` |

## 4. Zakres wersji 1

### 4.1 Wymagane (musi być)

1. **Nawigacja**: Pulpit, Zwroty, Reklamacje, Kopia zapasowa i ustawienia. Routing na hashu (`#/pulpit`, `#/zwroty`, `#/reklamacje`, `#/sprawa/<id>`, `#/nowy-zwrot`, `#/nowa-reklamacja`, `#/ustawienia`).
2. **Dodawanie, edycja i usuwanie** sprawy w obu rejestrach (usuwanie z potwierdzeniem).
3. **Automatyczny numer sprawy** nadawany atomowo w transakcji IndexedDB.
4. **Statusy** z historią zmian (kiedy, z jakiego na jaki, opcjonalna notatka). Dowolne przejście między statusami dozwolone, każde zapisane w historii.
5. **Dane klienta** (sekcja 5) z walidacją formatu e-maila, telefonu i numeru rachunku (ostrzeżenie, nie blokada).
6. **Dane produktu**: nazwa, SKU, ilość, numer zamówienia, data zamówienia, data dostawy, parametry oświetlenia (typ źródła, moc, napięcie, producent/marka, numer seryjny/partia).
7. **Powód/rodzaj wady** z listy rozwijanej (osobna lista dla zwrotów i reklamacji) + pole opisu.
8. **Zdjęcia wad**: dodawanie z dysku (wiele plików), kompresja w przeglądarce przez canvas (maks. dłuższy bok 1600 px, JPEG 0,8), podgląd miniatur, powiększenie, usuwanie. Limit 8 zdjęć na sprawę. Zdjęcia w osobnym store IndexedDB.
9. **Rozstrzygnięcie**: rodzaj decyzji, kwota zwrotu, koszt wysyłki, koszt straty towaru, stan zwróconego towaru, czy wraca na magazyn, data decyzji.
10. **Terminy i ostrzeżenia** (sekcja 7): data graniczna liczona automatycznie, znaczniki „w terminie / zbliża się / przeterminowane / zakończone” na liście i w karcie sprawy.
11. **Notatki** do sprawy (dziennik z datą i godziną).
12. **Lista**: wyszukiwanie tekstowe (numer sprawy, klient, SKU, numer zamówienia, nazwa produktu), filtry (status, powód, stan terminu, zakres dat zgłoszenia), sortowanie (data zgłoszenia, termin, numer, status), przełączanie „otwarte / zamknięte / wszystkie”.
13. **Pulpit**: liczba otwartych spraw per rejestr, liczba przeterminowanych i zbliżających się, top 5 powodów wad, top 5 produktów (SKU) z największą liczbą spraw, suma zwróconych kwot (bieżący miesiąc i rok), średni czas zamknięcia sprawy.
14. **Kopia zapasowa**: eksport do pliku JSON (ze zdjęciami jako base64, opcja „bez zdjęć”, opcja „dołącz numery rachunków”, domyślnie wyłączona, z ostrzeżeniem o wrażliwości pliku) oraz import z walidacją schematu i potwierdzeniem **zastąpienia** wszystkich danych. Zapis daty ostatniego eksportu w ustawieniach.
15. **Ustawienia**: liczba dni terminu dla zwrotów i reklamacji (domyślnie 14 i 14), próg „zbliża się” (domyślnie 3 dni), przycisk „usuń wszystkie dane” z podwójnym potwierdzeniem.
16. **Trwałość**: wywołanie `navigator.storage.persist()` oraz komunikat, gdy przeglądarka odmawia lub brakuje miejsca.
17. **Podstawowa dostępność i bezpieczeństwo**: etykiety powiązane z polami, obsługa klawiatury, kontrast, **escapowanie całej treści użytkownika** przy renderowaniu (brak `innerHTML` z danymi użytkownika), CSP w `<meta>` blokujące zewnętrzne zasoby.
18. **Podstawowa responsywność** (czytelność na tablecie/telefonie). Bez trybu ciemnego.

### 4.2 Poza zakresem v1 (sekcja 9 to lista na później)

Wszystko, czego nie ma w 4.1, w szczególności: wydruk karty sprawy, eksport CSV, tryb ciemny, przypomnienie o backupie, konfigurowalne statusy, szablony wiadomości, integracje, wiele użytkowników.

## 5. Model danych

Wszystkie identyfikatory: `crypto.randomUUID()`. Daty: ISO (`YYYY-MM-DD` dla dat, pełny ISO dla znaczników czasu). Kwoty: liczby w groszach (integer) lub liczby z dwoma miejscami, spójnie w całej aplikacji (zalecane: grosze).

### 5.1 Obiekt store `cases`

```
Case {
  id, register: "return" | "complaint",
  number: "ZW/2026/0001",
  status: <klucz statusu z sekcji 6>,
  createdAt, updatedAt, closedAt,
  reportedAt,            // data zgłoszenia reklamacji / wpływu oświadczenia o odstąpieniu
  orderNumber, orderDate, deliveryDate,
  customer: { name, email, phone,
              address: { street, zip, city },
              bankAccount },            // wrażliwe, domyślnie poza eksportem
  product: { name, sku, quantity,
             lightSource,               // lista: LED wbudowany, E27, E14, GU10, GU5.3, G9, inne, brak
             powerW, voltage,           // np. 230 V / 12 V / 24 V
             brand, serialOrBatch },
  reason: <klucz powodu>, description,
  photoIds: [ ... ],
  decision: {
    type,                               // sekcja 5.3
    decidedAt,
    communicatedAt,                     // data przekazania decyzji klientowi (reklamacje)
    refundAmount, refundedAt,           // zwroty i reklamacje ze zwrotem pieniędzy
    shippingCost, lossCost,
    goodsCondition,                     // jak nowy / uszkodzony / do utylizacji / do naprawy
    restock                             // true | false
  },
  history: [ { ts, from, to, note } ],
  notes:   [ { ts, text } ]
}
```

Indeksy: `register`, `status`, `reportedAt`, `number` (unikalny), `product.sku`, `orderNumber`.

### 5.2 Pozostałe store'y

- `photos`: `{ id, caseId, name, mime, width, height, blob, createdAt }`, indeks `caseId`.
- `settings`: pojedynczy rekord `{ returnDays, complaintDays, soonDays, lastExportAt, schemaVersion }`.
- `counters`: `{ key: "ZW-2026", value: 17 }`, zwiększany w tej samej transakcji, w której zapisywana jest nowa sprawa.

Wersja schematu (`schemaVersion`) i funkcja migracji od pierwszego dnia, także w pliku eksportu.

### 5.3 Rodzaje decyzji

- Zwrot: zwrot środków, wymiana, odmowa (np. towar zużyty/uszkodzony przez klienta), częściowy zwrot środków.
- Reklamacja: naprawa, wymiana, obniżenie ceny, zwrot pieniędzy (odstąpienie), odrzucona.

### 5.4 Listy powodów (startowe, edytowalne w kodzie w jednym pliku `js/models.js`)

- **Reklamacje**: nie świeci / nie włącza się, migotanie, buczenie lub szum, przegrzewanie się, uszkodzenie w transporcie, pęknięty lub uszkodzony klosz/szkło, wada wykonania/korozja/łuszczenie, nie działa pilot/ściemniacz/sterownik, niezgodność z opisem, brak elementów w zestawie, inne.
- **Zwroty**: odstąpienie bez podania przyczyny, nie pasuje stylem/kolorem, nie pasuje rozmiarem, niezgodny z oczekiwaniami, błędnie zamówiony, otrzymano uszkodzony, inne.

## 6. Statusy (rozbudowana ścieżka)

Statusy są stałą w `js/models.js`. Każdy ma klucz, etykietę PL, kolor znacznika i flagę `closed`.

**Zwroty (ZW):**
1. Zgłoszony
2. Oczekuje na klienta
3. Towar w drodze
4. Towar odebrany
5. Kontrola towaru
6. Decyzja podjęta
7. Realizacja (zwrot środków / wymiana)
8. Zamknięty *(closed)*
9. Anulowany *(closed)*

**Reklamacje (RK):**
1. Zgłoszona
2. Oczekuje na klienta
3. Towar w drodze
4. Towar odebrany
5. Diagnoza
6. Decyzja podjęta
7. Realizacja (naprawa / wymiana / zwrot / obniżka)
8. Zamknięta *(closed)*
9. Anulowana *(closed)*

Status „Oczekuje na klienta” może wystąpić w dowolnym momencie. Każda zmiana statusu trafia do `history`. Zmiana na status zamykający ustawia `closedAt`.

## 7. Terminy

Terminy są **konfigurowalne** (ustawienia) i liczone w dniach kalendarzowych. Wartości domyślne odzwierciedlają typowe terminy z polskiego prawa konsumenckiego, ale to **nie jest porada prawna**: właściciel sklepu powinien zweryfikować terminy u prawnika.

- **Reklamacja**: `termin = reportedAt + complaintDays` (domyślnie 14). Termin „zakończony”, gdy ustawione `decision.communicatedAt` lub status zamykający.
- **Zwrot**: `termin zwrotu środków = reportedAt + returnDays` (domyślnie 14), liczony od wpływu oświadczenia o odstąpieniu. Termin „zakończony”, gdy ustawione `decision.refundedAt` lub status zamykający.
- Dodatkowe ostrzeżenie (nieblokujące) w zwrotach: oświadczenie złożone później niż 14 dni od `deliveryDate`.

Stany: **w terminie** (zielony), **zbliża się** (≤ `soonDays` do terminu, żółty), **przeterminowane** (czerwony, z liczbą dni opóźnienia), **zakończone** (szary). Logika liczenia musi być czystą funkcją w `js/deadlines.js`, łatwą do przetestowania.

## 8. Architektura

```
index.html
css/styles.css
js/
  main.js          // start aplikacji, routing, inicjalizacja
  router.js        // routing na hashu
  db.js            // cienka warstwa nad IndexedDB (otwarcie, migracje, transakcje)
  repo.js          // operacje na cases / photos / settings / counters
  models.js        // statusy, powody, rodzaje decyzji, listy, stałe
  deadlines.js     // czyste funkcje liczenia terminów
  numbering.js     // numeracja ZW/RK per rok (w transakcji)
  validators.js    // e-mail, telefon, NRB (26 cyfr, suma kontrolna mod 97), ilości, kwoty
  backup.js        // eksport / import JSON, walidacja schematu
  images.js        // kompresja zdjęć przez canvas
  format.js        // daty, kwoty (pl-PL), escapowanie
  ui/
    layout.js  dashboard.js  caseList.js  caseForm.js  caseDetail.js  settings.js  components.js
tests/
  tests.html       // prosty własny runner asercji (bez bibliotek) dla funkcji czystych
README.md          // jak uruchomić lokalnie, jak działa backup
```

Zasady: bez zmiennych globalnych poza punktem wejścia, moduły ES, renderowanie przez `document.createElement`/`textContent` (bez wstrzykiwania danych użytkownika przez `innerHTML`), komentarze i nazwy w kodzie po angielsku, teksty interfejsu po polsku w jednym miejscu (łatwy przyszły przekład lub zmiana).

## 9. Lista na później (po wersji 1)

**Wygoda i raporty**
- Eksport CSV dla polskiego Excela (średnik, UTF-8 z BOM).
- Wydruk / PDF karty sprawy i protokołu przyjęcia towaru.
- Przypomnienie o kopii zapasowej, gdy od ostatniego eksportu minęło X dni.
- Tryb ciemny.
- Rozszerzone raporty: wskaźnik zwrotów per produkt/kategoria/producent, trendy miesięczne, wykresy.
- Import scalający (merge po `id`, nowszy `updatedAt` wygrywa) zamiast zastępowania.

**Obsługa spraw**
- Szablony wiadomości do klienta (potwierdzenie, odrzucenie, informacja o zwrocie środków) z podstawianiem pól.
- Konfigurowalne statusy, powody i listy w ustawieniach.
- Przypisanie osoby odpowiedzialnej, tagi, priorytety.
- Rejestr reklamacji do dostawcy/producenta (RMA, rozliczenie z dostawcą).
- Katalog produktów z podpowiadaniem SKU i parametrów; import katalogu z pliku CSV.
- Import zamówień z platformy sklepu (CSV z eksportu).
- Powiązanie z kurierem i numerem listu przewozowego, kody QR/etykiety na paczki.
- Wykrywanie powtarzających się wad (ta sama partia, ten sam producent).
- Ostrzeżenie o upływie 2-letniego okresu od dostawy dla reklamacji.

**Dane i bezpieczeństwo**
- Szyfrowanie danych lokalnych hasłem (Web Crypto).
- Polityka retencji / anonimizacja danych klientów po okresie przechowywania (RODO).
- PWA (instalowalna, działa offline).

**Platforma (po deployu)**
- Hosting statyczny, wersjonowanie, aktualizacje bez utraty danych.
- Serwer, konta użytkowników i logowanie, wielodostęp, synchronizacja między urządzeniami.
- Testy end-to-end.

## 10. Plan realizacji (etapy dla Claude Code)

Każdy etap kończy się działającą, sprawdzoną aplikacją.

**Etap 1: szkielet i dane.** Struktura plików, `index.html` + CSS (układ, nawigacja), router, `db.js` z migracjami, `repo.js`, `models.js`, numeracja w transakcji, ustawienia. Formularz i karta sprawy dla obu rejestrów (bez zdjęć), lista bez filtrów.

**Etap 2: logika sprawy.** Statusy z historią, notatki, rozstrzygnięcie, terminy (`deadlines.js` + testy w `tests/tests.html`), walidatory, znaczniki terminów na liście.

**Etap 3: lista i zdjęcia.** Wyszukiwanie, filtry, sortowanie, zakładka otwarte/zamknięte. Zdjęcia: kompresja, miniatury, podgląd, usuwanie, limity.

**Etap 4: pulpit i kopia zapasowa.** Statystyki, eksport/import JSON (z opcjami zdjęć i rachunków), walidacja importu, ostrzeżenia, `storage.persist()`, usuwanie wszystkich danych.

**Etap 5: dopracowanie.** Dostępność, responsywność, obsługa błędów i pustych stanów, CSP, README, przejście po liście kontrolnej poniżej.

## 11. Kryteria akceptacji v1

- Po odświeżeniu strony i ponownym otwarciu przeglądarki wszystkie sprawy i zdjęcia są nadal dostępne.
- Dodanie 3 zwrotów i 3 reklamacji daje numery `ZW/RRRR/0001–0003` i `RK/RRRR/0001–0003`, bez duplikatów także przy szybkim zapisie z dwóch kart.
- Zmiana statusu zapisuje wpis w historii; sprawa o dacie zgłoszenia sprzed 15 dni bez decyzji jest oznaczona jako przeterminowana; zmiana liczby dni w ustawieniach zmienia oznaczenia.
- Wyszukiwanie po SKU, numerze zamówienia i nazwisku znajduje właściwą sprawę.
- Zdjęcie 5 MB z telefonu po dodaniu zajmuje wyraźnie mniej miejsca (kompresja), a 9. zdjęcie jest odrzucone z komunikatem.
- Eksport → usunięcie wszystkich danych → import przywraca stan identyczny z wyjściowym (poza numerami rachunków, jeśli nie dołączono ich do eksportu).
- Wpisanie `<script>alert(1)</script>` w dowolne pole nie wykonuje kodu i wyświetla się jako zwykły tekst.
- Cały interfejs jest po polsku, daty `dd.mm.rrrr`, kwoty w formacie `1 234,50 zł`.
- Aplikacja nie wykonuje żadnych żądań sieciowych poza ładowaniem własnych plików.

## 12. Rozstrzygnięte kwestie (stan po etapie 5)

- Kwoty są przechowywane w groszach (liczby całkowite), formatowane przez `Intl` (`pl-PL`, PLN).
- Numeracja jest przydzielana atomowo w tej samej transakcji IndexedDB co zapis sprawy, więc działa poprawnie przy wielu kartach.
- Terminy (14 dni na zwrot i reklamację, próg ostrzeżenia 3 dni) są ustawieniami; to wskazówki robocze, nie porada prawna. Ostrzeżenie o 14-dniowym oknie odstąpienia nie blokuje zapisu.
- Zdjęcia: kompresja w canvas (maks. 1600 px dłuższy bok, JPEG 0,8, białe tło), limit 8 na sprawę.
- Kopia zapasowa JSON (zdjęcia w base64); numery rachunków bankowych domyślnie pomijane. Import waliduje plik i zastępuje dane w jednej transakcji.
- Bezpieczeństwo: CSP w `index.html` (bez zewnętrznych zasobów i bez `eval`), dane użytkownika wstawiane wyłącznie jako tekst.

Nadal otwarte: potwierdzenie terminów prawnych z prawnikiem (konsument/firma).

## 13. Wyniki testów etapu 5

- axe-core (WCAG 2.0/2.1 A i AA + best practice): 0 naruszeń na wszystkich widokach, 1280 px i 375 px.
- Brak przewijania poziomego strony przy 375 px; lista spraw na telefonie jako karty.
- 2000 spraw: lista ładuje się w ok. 0,6 s.
- Brak IndexedDB: czytelny komunikat zamiast pustej strony; nieoczekiwane błędy trafiają do komunikatu (toast).
- Nieprzetestowane: Safari/Firefox i fizyczny telefon, zdjęcia HEIC, ponad kilka tysięcy spraw.
