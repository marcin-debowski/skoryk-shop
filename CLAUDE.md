# SkorykShop

Sklep internetowy: sklep dla klientów i panel admina. Szczegóły widoków i zakres v1 są w `design/README.md`.

## Stack
- Backend: ASP.NET Core (.NET 10), EF Core, PostgreSQL, ASP.NET Identity z ciasteczkiem sesji
- Frontend: Angular 22; sklep z SSR, panel admina tylko po stronie klienta
- Płatności: ZEN. Wysyłka: Poczta Polska (kurier, odbiór w punkcie, paczka pocztowa)

## Komendy
- Baza: `docker compose up -d` (PostgreSQL na porcie 5433)
- API: `dotnet run --project backend/src/SkorykShop.Api --launch-profile http` (port 5234)
- Frontend: `cd frontend && npm start` (port 4200, `/api` przez proxy)
- Testy: `dotnet test` w `backend`, `npx ng test --watch=false` w `frontend`
- Migracja: `dotnet ef migrations add Nazwa --project src/SkorykShop.Api --output-dir Data/Migrations` w `backend`

## Zasady
- Zakres v1: bez wariantów i atrybutów produktów, rabatów, promocji, faktur, darmowej dostawy, importu CSV, sekcji Klienci i 2FA
- Status `Oplacone` tylko na podstawie zweryfikowanego IPN z ZEN, nigdy po powrocie klienta na stronę
- Backend: moduły w `Modules/<Nazwa>`, endpointy jako minimal API w metodach rozszerzających `Map...Endpoints`
- Frontend: komunikacja z API tylko w usługach, komponenty nie wołają `HttpClient`
- Kod sklepu działa też na serwerze, więc `window`, `document` i `localStorage` tylko po `isPlatformBrowser`
