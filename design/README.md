# Skoryk Shop – widoki do implementacji

Projekt widoków sklepu internetowego SKORYK (frontend: Angular, backend: ASP.NET Core Web API).
Ten folder to **referencja wizualna**: nie kopiuj plików 1:1, tylko odtwórz układ, style i treści w komponentach Angulara.

## Format plików `*.dc.html`

Każdy plik to jeden ekran zapisany w formacie edytora projektów:

- markup ekranu jest wewnątrz `<x-dc>…</x-dc>`, style są inline,
- `{{nazwa}}` to miejsca na dane, `<sc-for list="{{items}}" as="p">` to pętla (odpowiednik `@for`), `<sc-if value="{{x}}">` to warunek (`@if`),
- przykładowe dane są w bloku `<script type="text/x-dc">` w metodzie `renderVals()` – traktuj je jak mocki,
- **warianty ekranu** (np. pusty koszyk, brak w magazynie, statusy zamówienia) są opisane w atrybucie `data-props` tego bloku; w `renderVals()` widać, co zmienia każdy wariant,
- linia `<script src="./support.js">` i tagi `<helmet>` dotyczą tylko edytora – pomiń je.

## Renderowanie

- **Sklep: SSR** (Angular SSR) – strony katalogu, produktu i strony statyczne muszą być renderowane po stronie serwera (SEO, szybkość pierwszego wyświetlenia).
- **Panel admina: tylko po stronie klienta** (CSR), osobny lazy-loaded obszar, wyłączony z SSR i z indeksowania.

## Ekrany → trasy → komponenty

### Sklep – zakupy (`shop`, SSR)

| Plik | Trasa | Komponent |
|---|---|---|
| `Main.dc.html` | `/` | `HomePageComponent` |
| `Category.dc.html` | `/kategoria/:slug`, `/szukaj?q=` | `ProductListPageComponent` (warianty: lista, pusta kategoria, brak wyników) |
| `Product.dc.html` | `/produkt/:slug` | `ProductPageComponent` (warianty: w magazynie, brak w magazynie) |
| `Cart.dc.html` | `/koszyk` | `CartPageComponent` (wariant: pusty koszyk) |
| `Checkout.dc.html` | `/zamowienie` | `CheckoutPageComponent` |
| `PaymentStatus.dc.html` | `/zamowienie/:id/status` | `PaymentStatusPageComponent` (sukces, oczekiwanie, błąd z ponowieniem) |

### Sklep – konto i strony pomocnicze

| Plik | Trasa | Komponent |
|---|---|---|
| `Login.dc.html` | `/logowanie` | `LoginPageComponent` |
| `Register.dc.html` | `/rejestracja` | `RegisterPageComponent` |
| `PasswordReset.dc.html` | `/reset-hasla`, `/reset-hasla/:token` | `PasswordResetPageComponent` (podaj e-mail, wysłano, nowe hasło) |
| `AccountOrders.dc.html` | `/konto/zamowienia` | `AccountOrdersComponent` |
| `AccountOrder.dc.html` | `/konto/zamowienia/:id` | `AccountOrderComponent` |
| `AccountAddresses.dc.html` | `/konto/adresy` | `AccountAddressesComponent` |
| `AccountProfile.dc.html` | `/konto/dane` | `AccountProfileComponent` |
| `Tracking.dc.html` | `/sledzenie` | `TrackingPageComponent` |
| `StaticPage.dc.html` | `/regulamin`, `/polityka-prywatnosci`, `/dostawa-i-platnosci`, `/zwroty-i-reklamacje`, `/kontakt` | `StaticPageComponent` (jeden szablon) |
| `NotFound.dc.html` | `**` | `NotFoundPageComponent` (odpowiedź HTTP 404 w SSR) |

Konto (`/konto/**`) chronione guardem zalogowanego klienta.

Wspólne komponenty: `ShopHeaderComponent` (logo, wyszukiwarka, konto, koszyk z licznikiem, menu kategorii), `ShopFooterComponent`, `ProductCardComponent`, `AccountLayoutComponent` (menu konta).

### Panel admina (`admin`, CSR, guard z rolą Admin)

| Plik | Trasa | Komponent |
|---|---|---|
| `AdminLogin.dc.html` | `/admin/logowanie` | `AdminLoginComponent` |
| `AdminDashboard.dc.html` | `/admin` | `DashboardComponent` |
| `AdminOrders.dc.html` | `/admin/zamowienia` | `OrderListComponent` (wariant: brak wyników) |
| `AdminOrder.dc.html` | `/admin/zamowienia/:id` | `OrderDetailsComponent` (warianty statusu: opłacone, płatność nieudana, anulowane, zwrot) |
| `AdminOrderRefund.dc.html` | dialog na `/admin/zamowienia/:id` | `RefundDialogComponent` |
| `AdminProducts.dc.html` | `/admin/produkty` | `ProductListComponent` |
| `AdminProductForm.dc.html` | `/admin/produkty/nowy`, `/admin/produkty/:id` | `ProductFormComponent` |
| `AdminCategories.dc.html` | `/admin/kategorie` | `CategoriesComponent` (drzewo + formularz) |
| `AdminShipping.dc.html` | `/admin/wysylka` | `ShippingSettingsComponent` |
| `AdminPayments.dc.html` | `/admin/platnosci` | `PaymentSettingsComponent` (warianty: połączono, błąd, brak konfiguracji) |

Wspólne: `AdminLayoutComponent` z bocznym menu w kolejności: Dashboard, Zamówienia, Produkty, Kategorie, Wysyłka, Płatności. Licznik przy „Zamówieniach” = liczba zamówień do wysłania.

**Poza pierwszą wersją:** sekcje Klienci i Ustawienia oraz logowanie dwuetapowe (2FA) w panelu admina.

## Założenia biznesowe

- **Płatności wyłącznie przez ZEN.** Klient po złożeniu zamówienia jest przekierowywany do ZEN; metodę płatności wybiera po stronie ZEN.
- Status `Oplacone` ustawiamy **wyłącznie na podstawie IPN** z ZEN (z weryfikacją podpisu), nigdy na podstawie powrotu klienta na stronę. Endpoint: `POST /api/payments/zen/ipn`.
- **Dostawa wyłącznie Pocztą Polską**: Kurier Poczty Polskiej, odbiór w punkcie (placówka / automat / punkt partnerski, wybór na mapie), paczka pocztowa. Cena i dostępność każdej metody ustawiane w panelu. Waga i wymiary produktu służą do wyliczenia gabarytu.
- **Produkty nie mają atrybutów ani wariantów.** Produkt = jedna cena brutto + VAT, jeden SKU, jeden stan magazynowy.
- **Produkt może należeć do wielu kategorii** (relacja wiele-do-wielu).
- Produkt ma krótki opis, pełny opis, zdjęcia, SEO oraz dane GPSR: producent, adres producenta, informacje o bezpieczeństwie.
- Zwroty środków zlecane z panelu przez ZEN (kwota, powód); status `Zwrot` po potwierdzeniu w IPN.
- Statusy zamówienia: `Nowe → OczekujeNaPlatnosc → Oplacone → WRealizacji → Wyslane → Dostarczone`, plus `PlatnoscNieudana`, `Anulowane`, `Zwrot`.

## Wartości do uzupełnienia

Wszystko w nawiasach kwadratowych to placeholdery: `[CENA] zł` (koszty dostawy), `[SUMA]`, `[CZAS WYSYŁKI]`, `[METODA PŁATNOŚCI]` (z danych ZEN), `[ID_TRANSAKCJI]`, `[NUMER PRZESYŁKI]`, `[NAZWA PRODUCENTA]`, `[ADRES PRODUCENTA]`, `[DOMENA]`, `[liczba]`, `[DATA]`, dane firmy w stopce i na stronie Kontakt. Liczby na dashboardzie, nazwy produktów i klientów są przykładowe.

## Styl

| Token | Wartość | Użycie |
|---|---|---|
| `--color-bg` | `#FAFAF9` | tło sklepu |
| `--color-bg-admin` | `#F5F5F4` | tło panelu |
| `--color-surface` | `#FFFFFF` | karty, sekcje |
| `--color-ink` | `#1C1917` | tekst, ciemne przyciski, sidebar admina, stopka |
| `--color-muted` | `#57534E` | tekst pomocniczy |
| `--color-border` | `#E7E5E4` | obramowania kart |
| `--color-input-border` | `#D6D3D1` | obramowania pól |
| `--color-accent` | `#C2410C` | główne CTA, aktywne elementy |
| `--color-accent-soft` | `#FFEDD5` / `#FFF7ED` | tła wyróżnień |
| `--color-success` | `#15803D` (tekst), `#DCFCE7` / `#166534` (badge) | dostępność, opłacone |
| `--color-warning` | `#B45309`, `#FEF3C7` / `#92400E` | niski stan, do nadania, zwrot |
| `--color-danger` | `#B91C1C`, `#FEE2E2` / `#991B1B`, `#FCA5A5` | usuwanie, błędy, anulowane |
| `--color-info` | `#DBEAFE` / `#1E40AF` | wysłane |

- Fonty (Google Fonts): **Space Grotesk** 500/700 – nagłówki, logo, ceny; **Inter** 400/500/600 – tekst.
- Zaokrąglenia: 10px (pola, przyciski), 14–16px (karty), 20px (hero, karty logowania), 999px (pigułki/badge).
- Minimalna wysokość klikalnych elementów: 44px.
- Kontener sklepu: `max-width: 1280px`, padding 24px. Układy oparte na flex-wrap / grid `auto-fill`, żeby działały na telefonie; filtry listy produktów to panel rozwijany (`<details>`).

## Endpointy API (szkic)

Sklep:
- `GET /api/categories` (drzewo), `GET /api/categories/{slug}`
- `GET /api/products?category=&q=&priceMin=&priceMax=&inStock=&sort=&page=` (sort: `newest`, `price_asc`, `price_desc`, `name_asc`)
- `GET /api/products/{slug}`, `GET /api/products/{id}/related`
- `GET/POST/PUT/DELETE /api/cart`
- `GET /api/shipping-methods`
- `POST /api/orders` → zwraca URL przekierowania do ZEN
- `POST /api/payments/zen/ipn` (powiadomienie z ZEN)
- `GET /api/orders/{id}/status`, `POST /api/orders/{id}/retry-payment`
- `POST /api/auth/login`, `POST /api/auth/register`, `POST /api/auth/password-reset`, `POST /api/auth/password-reset/confirm`
- `GET /api/account/orders`, `GET /api/account/orders/{id}`, CRUD `/api/account/addresses`, `GET/PUT /api/account/profile`, `PUT /api/account/password`
- `GET /api/tracking?order=&email=`
- `GET /api/pages/{slug}` (strony statyczne)

Admin:
- `POST /api/admin/auth/login`
- `GET /api/admin/dashboard`
- `GET /api/admin/orders?status=&q=&dateFrom=&dateTo=&shipping=&page=`, `GET /api/admin/orders/{id}`, `PUT /api/admin/orders/{id}/status`, notatki
- `POST /api/admin/orders/{id}/shipment` (utworzenie przesyłki w API Poczty Polskiej), `GET /api/admin/orders/{id}/label` (etykieta PDF)
- `POST /api/admin/orders/{id}/refund` (kwota, powód → zlecenie zwrotu w ZEN)
- CRUD `/api/admin/products`, `POST /api/admin/products/{id}/images`, akcje masowe
- CRUD `/api/admin/categories` + `PUT /api/admin/categories/order` (drag & drop)
- `GET/PUT /api/admin/settings/shipping`
- `GET/PUT /api/admin/settings/payments`, `POST /api/admin/settings/payments/test`

## Kolejność pracy (pionowo)

Każda funkcja powstaje od razu z API i frontendem, do działającego końca:

1. **Fundament** – repozytorium, Angular z SSR (sklep) i CSR (admin), ASP.NET Core, baza danych, migracje, logowanie admina, layouty, zmienne stylów.
2. **Katalog i panel** – kategorie i produkty: API + ekrany admina (kategorie, lista produktów, formularz z GPSR i SEO, zdjęcia).
3. **Sklep** – strona główna, lista produktów z filtrami i wyszukiwaniem, karta produktu, strony statyczne, 404 – na prawdziwym API, z SSR.
4. **Koszyk i zamówienie** – koszyk, checkout, konta klientów (logowanie, rejestracja, reset hasła, konto).
5. **Płatności ZEN** – przekierowanie, `POST /api/payments/zen/ipn`, wynik płatności, ponowienie, ustawienia płatności w panelu, tryb testowy.
6. **Poczta Polska** – ustawienia wysyłki, wybór punktu na mapie, nadawanie przesyłek i etykiety, śledzenie.
7. **Obsługa zamówień** – lista i szczegóły zamówień w panelu, zmiany statusów, zwroty, e-maile do klienta, dashboard.
8. **Przygotowanie do startu** – treści stron prawnych, tryb produkcyjny ZEN, testy end-to-end, monitoring, kopie zapasowe, SEO (sitemap, meta).
