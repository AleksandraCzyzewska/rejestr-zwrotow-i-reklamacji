# CLAUDE.md: Rejestr zwrotów i reklamacji

Przeglądarkowa aplikacja do prowadzenia zwrotów (`ZW`) i reklamacji (`RK`) w sklepie z lampami i oświetleniem. Pełny opis w `SPEC.md`, uruchamianie w `README.md`.

## Założenia (twarde)

- Czysty HTML, CSS i JavaScript (moduły ES). Bez frameworków, bibliotek, kroku budowania i zasobów z internetu.
- Bez serwera i logowania. Dane są tylko w przeglądarce (IndexedDB).
- Interfejs po polsku. Kod, nazwy i komentarze po angielsku.
- Uruchamianie lokalne: `python -m http.server 8000`, potem `http://localhost:8000`. Zawsze ten sam port, bo dane są zapisane osobno dla każdego adresu.

## Zasady pracy

1. **Teksty tylko po polsku, w jednym pliku.** Wszystkie teksty interfejsu piszemy po polsku i trzymamy w `js/strings.js`, nie w pozostałym kodzie.
2. **Dane klienta tylko jako tekst.** Treść wpisaną przez użytkownika wstawiamy wyłącznie jako tekst (przez `h()` lub `textContent`), nigdy przez `innerHTML`.
3. **Kwoty w groszach.** Kwoty przechowujemy jako liczby całkowite w groszach i wyświetlamy je tylko przez `formatMoney`.
4. **Testy przed „gotowe”.** Przed zakończeniem zadania uruchamiamy `tests/tests.html` oraz sprawdzamy zmianę w przeglądarce i nie zgłaszamy gotowości, gdy coś nie przechodzi.

## Układ projektu

- `index.html`, `css/styles.css`
- `js/`: `main.js` (start), `router.js`, `db.js` i `repo.js` (IndexedDB), `models.js` (statusy, powody, listy), `deadlines.js` (terminy), `backup.js`, `images.js`, `format.js`, `strings.js`, `ui/` (widoki)
- `tests/tests.html`: własny runner testów funkcji czystych (tytuł karty pokazuje `PASS(n)` lub `FAIL(n)`)

## Do pamiętania

- Terminy prawne (14 dni) są ustawieniami roboczymi, to nie jest porada prawna.
- Kopia zapasowa JSON domyślnie pomija numery rachunków klientów. Import zastępuje wszystkie dane.
- Lista rzeczy na później (CSV, wydruk, import zamówień z BaseLinkera itd.) jest w `SPEC.md`, sekcja 9.
