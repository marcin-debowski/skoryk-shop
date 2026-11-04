# SkorykShop

Sklep internetowy z panelem administracyjnym.

- `backend/`: ASP.NET Core Web API (.NET 10), EF Core, PostgreSQL
- `frontend/`: Angular z SSR (sklep) i renderowaniem po stronie klienta (panel admina)
- `design/`: referencja wizualna i opis ekranów, zobacz [design/README.md](design/README.md)

## Uruchomienie lokalne

Wymagane: .NET 10 SDK, Node.js 24, Docker Desktop.

1. Uruchom bazę danych:

   ```
   docker compose up -d
   ```

2. Ustaw dane pierwszego administratora (jednorazowo):

   ```
   cd backend
   dotnet user-secrets set "Admin:Email" "twoj@adres.pl" --project src/SkorykShop.Api
   dotnet user-secrets set "Admin:Password" "twoje-haslo" --project src/SkorykShop.Api
   ```

3. Uruchom API. Migracje wykonają się automatycznie w trybie Development:

   ```
   dotnet run --project src/SkorykShop.Api --launch-profile http
   ```

4. W drugim terminalu uruchom frontend:

   ```
   cd frontend
   npm start
   ```

Sklep działa pod adresem http://localhost:4200, a panel admina pod http://localhost:4200/admin.

Baza z `docker-compose.yml` nasłuchuje na porcie 5433, żeby nie kolidować z lokalnym PostgreSQL.

## Produkcja

Serwer SSR przyjmuje tylko żądania z dozwolonych hostów. Ustaw zmienną `NG_ALLOWED_HOSTS` na domenę sklepu, np. `NG_ALLOWED_HOSTS=sklep.example.pl`.

## Testy

```
cd backend && dotnet test
cd frontend && npx ng test --watch=false
```
