# SkorykShop – plan prac

Zakres v1 i zasady są w `CLAUDE.md`, a widoki w `design/README.md`.

## Etap 1: fundament ✅
- [x] Backend: ASP.NET Core, PostgreSQL w Dockerze, pierwsza migracja
- [x] Logowanie admina: `/api/admin/auth` (login, logout, me), blokada po 5 błędach
- [x] Frontend: Angular z SSR dla sklepu, panel tylko po stronie klienta
- [x] Layouty sklepu i panelu, logowanie admina, strona 404
- [x] Testy backendu i frontendu, pierwszy commit
- [x] `logout()` w panelu: wracać na logowanie także przy błędzie API
- [ ] Ręczne sprawdzenie ekranów w przeglądarce (Playwright MCP)

## Etap 2: katalog w panelu admina
### 2.1 Kategorie (płaska lista, bez podkategorii)
- [x] Encja `Category`, konfiguracja i migracja `AddCategories`
- [x] Endpointy `/api/admin/categories`: lista, dodawanie, edycja, usuwanie
- [x] Zmiana kolejności (`SortOrder`)
- [x] Walidacja: wymagana nazwa, unikalny slug
- [x] Testy endpointów
- [x] Frontend: usługa `AdminCategoriesService`
- [x] Frontend: ekran listy i formularz edycji

### 2.2 Produkty
- [x] Encja `Product`, relacja wiele-do-wielu z kategoriami, migracja
- [x] Blokada usunięcia kategorii z przypisanymi produktami
- [x] Endpointy: lista z wyszukiwaniem, filtrami i paginacją, CRUD
- [x] Testy endpointów
- [x] Frontend: lista produktów i formularz (GPSR, SEO, cena, stan, wymiary)

### 2.3 Zdjęcia
- [x] Upload na dysk, kolejność, zdjęcie główne
- [x] Zdjęcie kategorii
- [x] Frontend: dodawanie i porządkowanie zdjęć
- [ ] Zmniejszanie zdjęć i miniatury (teraz zapisujemy oryginał)

### 2.4 Akcje masowe
- [x] Zmiana statusu, przypisanie kategorii, usuwanie
- [x] Frontend: zaznaczanie i pasek akcji

## Etap 3: sklep
- [x] Strona główna: kategorie i nowości
- [x] Lista produktów: filtry (cena, dostępność), sortowanie, paginacja
- [x] Wyszukiwarka
- [x] Karta produktu: galeria, dostępność, GPSR, dostawa i zwroty
- [x] Strony statyczne (tabela `Pages`)
- [x] SSR: pobieranie danych z API na serwerze, przekazywanie `/api` na produkcji
- [x] SEO: meta tagi, sitemap
- [ ] Edycja stron informacyjnych w panelu (teraz treść startowa z `DefaultPages`)
- [ ] Ceny dostawy i czas wysyłki na karcie produktu (po ustawieniach wysyłki, etap 6)

## Etap 4: koszyk i konta klientów
- [ ] Koszyk w bazie (gość przez ciasteczko, przypisanie po zalogowaniu)
- [ ] Włączyć „Dodaj do koszyka” na karcie produktu i dodać przycisk na kartach w listach
- [ ] Checkout: dane, dostawa, zgody
- [ ] Zmniejszanie stanu przy zamówieniu i zwrot przy nieudanej płatności
- [ ] Rejestracja, logowanie, reset hasła klienta
- [ ] Konto klienta: zamówienia, adresy, dane, usunięcie konta
- [ ] Sprawdzić `SameSite` ciasteczka przy powrocie z ZEN

## Etap 5: płatności ZEN
- [ ] Przekierowanie do ZEN po złożeniu zamówienia
- [ ] `POST /api/payments/zen/ipn` z weryfikacją podpisu i ochroną przed duplikatami
- [ ] Ekran wyniku płatności: sukces, oczekiwanie, błąd z ponowieniem
- [ ] Sprawdzanie płatności bez statusu w tle
- [ ] Zwroty z panelu
- [ ] Ustawienia płatności w panelu, tryb testowy i produkcyjny

## Etap 6: Poczta Polska
- [ ] Ustawienia wysyłki: metody, ceny, czas wysyłki
- [ ] Wybór punktu odbioru na mapie
- [ ] Nadawanie przesyłek i etykiety PDF (e-Nadawca, nowy adres API)
- [ ] Śledzenie przesyłki

## Etap 7: obsługa zamówień
- [ ] Lista zamówień z filtrami
- [ ] Szczegóły zamówienia: statusy, historia, notatki
- [ ] Usuwanie produktu z zamówieniami jako archiwizacja (przeniesione z 2.2)
- [ ] E-maile do klienta
- [ ] Dashboard

## Etap 8: start
- [ ] Treści prawne: regulamin, polityka prywatności, odstąpienie od umowy
- [ ] Testy E2E (Playwright Test)
- [ ] Bezpieczeństwo: limit żądań logowania, `AllowedHosts`, nagłówki
- [ ] Hosting, wdrożenie, migracje na produkcji, `NG_ALLOWED_HOSTS`
- [ ] Kopie zapasowe i monitoring
- [ ] Tryb produkcyjny ZEN i testowe zakupy

## Sprawy poza kodem
- [ ] ZEN: umowa i dostęp do środowiska testowego
- [ ] Poczta Polska: konto e-Nadawca, dostęp do API, mapa punktów, dokumentacja śledzenia
- [ ] Treści prawne z prawnikiem
- [ ] Wybór hostingu i przechowywania zdjęć
