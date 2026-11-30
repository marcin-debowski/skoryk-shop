using Microsoft.EntityFrameworkCore;
using SkorykShop.Api.Data;
using SkorykShop.Api.Modules.Identity;
using static SkorykShop.Api.Modules.Catalog.CatalogText;

namespace SkorykShop.Api.Modules.Catalog;

public static class AdminProductEndpoints
{
    public const int DefaultPageSize = 20;
    public const int MaxPageSize = 100;

    /// <summary>Najwyższa cena, jaka mieści się w kolumnie numeric(10,2).</summary>
    private const decimal MaxPrice = 99_999_999.99m;
    private static readonly int[] VatRates = [23, 8, 5, 0];

    public record ProductRequest(
        string Name,
        string Slug,
        string Sku,
        string? ShortDescription,
        string? Description,
        decimal PriceGross,
        int VatRate,
        int Stock,
        int? WeightGrams,
        int? LengthMm,
        int? WidthMm,
        int? HeightMm,
        string? ManufacturerName,
        string? ManufacturerAddress,
        string? ManufacturerContact,
        string? ResponsiblePerson,
        string? SafetyInfo,
        string? SeoTitle,
        string? SeoDescription,
        ProductStatus Status,
        bool IsNew,
        List<Guid> CategoryIds);

    public record ProductResponse(
        Guid Id,
        string Name,
        string Slug,
        string Sku,
        string? ShortDescription,
        string? Description,
        decimal PriceGross,
        int VatRate,
        int Stock,
        int? WeightGrams,
        int? LengthMm,
        int? WidthMm,
        int? HeightMm,
        string? ManufacturerName,
        string? ManufacturerAddress,
        string? ManufacturerContact,
        string? ResponsiblePerson,
        string? SafetyInfo,
        string? SeoTitle,
        string? SeoDescription,
        ProductStatus Status,
        bool IsNew,
        List<Guid> CategoryIds,
        List<ImageResponse> Images,
        DateTimeOffset CreatedAt,
        DateTimeOffset UpdatedAt);

    public record ImageResponse(Guid Id, string Url);

    public record ProductListItem(
        Guid Id,
        string Name,
        string? ImageUrl,
        string Sku,
        decimal PriceGross,
        int Stock,
        ProductStatus Status,
        List<string> Categories,
        DateTimeOffset UpdatedAt);

    public record ProductPage(List<ProductListItem> Items, int TotalCount, int Page, int PageSize);

    public static void MapAdminProductEndpoints(this IEndpointRouteBuilder routes)
    {
        var group = routes.MapGroup("/api/admin/products").RequireAuthorization(AppRoles.Admin);

        group.MapGet("/", async (
            AppDbContext db,
            string? search,
            ProductStatus? status,
            Guid? categoryId,
            string? stock,
            int page = 1,
            int pageSize = DefaultPageSize) =>
        {
            page = Math.Max(page, 1);
            pageSize = Math.Clamp(pageSize, 1, MaxPageSize);

            var query = db.Products.AsQueryable();
            if (!string.IsNullOrWhiteSpace(search))
            {
                var term = search.Trim().ToLower();
                query = query.Where(p => p.Name.ToLower().Contains(term) || p.Sku.ToLower().Contains(term));
            }
            if (status is not null)
            {
                query = query.Where(p => p.Status == status);
            }
            if (categoryId is not null)
            {
                query = query.Where(p => p.Categories.Any(c => c.Id == categoryId));
            }
            // stock=low: niski stan (1-9 szt.), stock=out: brak.
            if (stock == "low")
            {
                query = query.Where(p => p.Stock > 0 && p.Stock < Product.LowStockThreshold);
            }
            else if (stock == "out")
            {
                query = query.Where(p => p.Stock == 0);
            }

            var totalCount = await query.CountAsync();
            var items = await query
                .OrderByDescending(p => p.UpdatedAt)
                .ThenBy(p => p.Id)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .Select(p => new ProductListItem(
                    p.Id,
                    p.Name,
                    p.Images.OrderBy(i => i.SortOrder).Select(i => ImageStorage.RequestPath + "/" + i.FileName).FirstOrDefault(),
                    p.Sku,
                    p.PriceGross,
                    p.Stock,
                    p.Status,
                    p.Categories.OrderBy(c => c.SortOrder).Select(c => c.Name).ToList(),
                    p.UpdatedAt))
                .ToListAsync();

            return Results.Ok(new ProductPage(items, totalCount, page, pageSize));
        });

        group.MapGet("/{id:guid}", async (Guid id, AppDbContext db) =>
            await FindWithCategoriesAsync(db, id) is { } product
                ? Results.Ok(ToResponse(product))
                : Results.NotFound());

        group.MapPost("/", async (ProductRequest request, AppDbContext db) =>
        {
            var errors = await ValidateAsync(request, db, existingId: null);
            if (errors.Count > 0)
            {
                return Results.ValidationProblem(errors);
            }

            var now = DateTimeOffset.UtcNow;
            var product = new Product
            {
                Name = request.Name.Trim(),
                Slug = request.Slug.Trim(),
                Sku = request.Sku.Trim(),
                CreatedAt = now,
            };
            await ApplyAsync(product, request, db, now);

            db.Products.Add(product);
            await db.SaveChangesAsync();
            return Results.Created($"/api/admin/products/{product.Id}", ToResponse(product));
        });

        group.MapPut("/{id:guid}", async (Guid id, ProductRequest request, AppDbContext db) =>
        {
            var product = await FindWithCategoriesAsync(db, id);
            if (product is null)
            {
                return Results.NotFound();
            }

            var errors = await ValidateAsync(request, db, existingId: id);
            if (errors.Count > 0)
            {
                return Results.ValidationProblem(errors);
            }

            await ApplyAsync(product, request, db, DateTimeOffset.UtcNow);
            await db.SaveChangesAsync();
            return Results.Ok(ToResponse(product));
        });

        // Zamówień jeszcze nie ma, więc produkt usuwamy na stałe.
        // Gdy dojdą zamówienia (etap 7), produkt z zamówieniami będzie archiwizowany.
        group.MapDelete("/{id:guid}", async (Guid id, AppDbContext db, ImageStorage storage) =>
        {
            var product = await db.Products.Include(p => p.Images).FirstOrDefaultAsync(p => p.Id == id);
            if (product is null)
            {
                return Results.NotFound();
            }

            db.Products.Remove(product);
            await db.SaveChangesAsync();
            foreach (var image in product.Images)
            {
                storage.Delete(image.FileName);
            }
            return Results.NoContent();
        });
    }

    private static Task<Product?> FindWithCategoriesAsync(AppDbContext db, Guid id) =>
        db.Products.Include(p => p.Categories).Include(p => p.Images).FirstOrDefaultAsync(p => p.Id == id);

    private static async Task ApplyAsync(Product product, ProductRequest request, AppDbContext db, DateTimeOffset now)
    {
        product.Name = request.Name.Trim();
        product.Slug = request.Slug.Trim();
        product.Sku = request.Sku.Trim();
        product.ShortDescription = EmptyToNull(request.ShortDescription);
        product.Description = EmptyToNull(request.Description);
        product.PriceGross = request.PriceGross;
        product.VatRate = request.VatRate;
        product.Stock = request.Stock;
        product.WeightGrams = request.WeightGrams;
        product.LengthMm = request.LengthMm;
        product.WidthMm = request.WidthMm;
        product.HeightMm = request.HeightMm;
        product.ManufacturerName = EmptyToNull(request.ManufacturerName);
        product.ManufacturerAddress = EmptyToNull(request.ManufacturerAddress);
        product.ManufacturerContact = EmptyToNull(request.ManufacturerContact);
        product.ResponsiblePerson = EmptyToNull(request.ResponsiblePerson);
        product.SafetyInfo = EmptyToNull(request.SafetyInfo);
        product.SeoTitle = EmptyToNull(request.SeoTitle);
        product.SeoDescription = EmptyToNull(request.SeoDescription);
        product.Status = request.Status;
        product.IsNew = request.IsNew;
        product.UpdatedAt = now;

        var categoryIds = request.CategoryIds ?? [];
        var categories = await db.Categories.Where(c => categoryIds.Contains(c.Id)).ToListAsync();
        product.Categories.Clear();
        product.Categories.AddRange(categories);
    }

    private static async Task<Dictionary<string, string[]>> ValidateAsync(
        ProductRequest request, AppDbContext db, Guid? existingId)
    {
        var errors = new Dictionary<string, string[]>();
        var name = request.Name?.Trim();
        var slug = request.Slug?.Trim();
        var sku = request.Sku?.Trim();

        if (string.IsNullOrEmpty(name))
        {
            errors["name"] = ["Podaj nazwę produktu."];
        }
        else if (name.Length > Product.NameMaxLength)
        {
            errors["name"] = [$"Nazwa może mieć najwyżej {Product.NameMaxLength} znaków."];
        }

        if (string.IsNullOrEmpty(slug))
        {
            errors["slug"] = ["Podaj adres (slug)."];
        }
        else if (slug.Length > Product.SlugMaxLength || !IsSlug(slug))
        {
            errors["slug"] = ["Adres może zawierać tylko małe litery a-z, cyfry i pojedyncze myślniki."];
        }
        else if (await db.Products.AnyAsync(p => p.Slug == slug && p.Id != existingId))
        {
            errors["slug"] = ["Produkt z takim adresem już istnieje."];
        }

        if (string.IsNullOrEmpty(sku))
        {
            errors["sku"] = ["Podaj SKU."];
        }
        else if (sku.Length > Product.SkuMaxLength)
        {
            errors["sku"] = [$"SKU może mieć najwyżej {Product.SkuMaxLength} znaki."];
        }
        else if (await db.Products.AnyAsync(p => p.Sku == sku && p.Id != existingId))
        {
            errors["sku"] = ["Produkt z takim SKU już istnieje."];
        }

        if (request.PriceGross < 0 || request.PriceGross > MaxPrice)
        {
            errors["priceGross"] = ["Cena musi być od 0 do 99 999 999,99 zł."];
        }
        else if (decimal.Round(request.PriceGross, 2) != request.PriceGross)
        {
            errors["priceGross"] = ["Cena może mieć najwyżej dwa miejsca po przecinku."];
        }

        if (!VatRates.Contains(request.VatRate))
        {
            errors["vatRate"] = ["Stawka VAT może wynosić 23, 8, 5 albo 0%."];
        }

        if (request.Stock < 0)
        {
            errors["stock"] = ["Stan magazynowy nie może być ujemny."];
        }

        AddPositiveError(errors, "weightGrams", request.WeightGrams);
        AddPositiveError(errors, "lengthMm", request.LengthMm);
        AddPositiveError(errors, "widthMm", request.WidthMm);
        AddPositiveError(errors, "heightMm", request.HeightMm);

        AddLengthError(errors, "shortDescription", request.ShortDescription, Product.ShortDescriptionMaxLength);
        AddLengthError(errors, "description", request.Description, Product.DescriptionMaxLength);
        AddLengthError(errors, "manufacturerName", request.ManufacturerName, Product.ManufacturerNameMaxLength);
        AddLengthError(errors, "manufacturerAddress", request.ManufacturerAddress, Product.ManufacturerAddressMaxLength);
        AddLengthError(errors, "manufacturerContact", request.ManufacturerContact, Product.ManufacturerContactMaxLength);
        AddLengthError(errors, "responsiblePerson", request.ResponsiblePerson, Product.ResponsiblePersonMaxLength);
        AddLengthError(errors, "safetyInfo", request.SafetyInfo, Product.SafetyInfoMaxLength);
        AddLengthError(errors, "seoTitle", request.SeoTitle, Product.SeoTitleMaxLength);
        AddLengthError(errors, "seoDescription", request.SeoDescription, Product.SeoDescriptionMaxLength);

        if (!Enum.IsDefined(request.Status))
        {
            errors["status"] = ["Nieznany status produktu."];
        }

        var categoryIds = (request.CategoryIds ?? []).Distinct().ToList();
        if (categoryIds.Count > 0
            && await db.Categories.CountAsync(c => categoryIds.Contains(c.Id)) != categoryIds.Count)
        {
            errors["categoryIds"] = ["Wybrana kategoria nie istnieje."];
        }

        // Szkic może być niepełny. Produkt widoczny w sklepie musi mieć cenę i dane producenta (GPSR).
        if (request.Status == ProductStatus.Active)
        {
            if (request.PriceGross == 0)
            {
                errors.TryAdd("priceGross", ["Aktywny produkt musi mieć cenę."]);
            }
            AddRequiredForActive(errors, "manufacturerName", request.ManufacturerName, "Podaj nazwę producenta.");
            AddRequiredForActive(errors, "manufacturerAddress", request.ManufacturerAddress, "Podaj adres producenta.");
            AddRequiredForActive(errors, "manufacturerContact", request.ManufacturerContact, "Podaj e-mail lub stronę producenta.");
        }

        return errors;
    }

    /// <summary>Czy zapisany produkt ma wszystko, czego wymaga status „Aktywny” (cena i dane producenta).</summary>
    internal static bool CanBeActive(Product product) =>
        product.PriceGross > 0
        && !string.IsNullOrWhiteSpace(product.ManufacturerName)
        && !string.IsNullOrWhiteSpace(product.ManufacturerAddress)
        && !string.IsNullOrWhiteSpace(product.ManufacturerContact);

    private static void AddPositiveError(Dictionary<string, string[]> errors, string field, int? value)
    {
        if (value <= 0)
        {
            errors[field] = ["Wartość musi być większa od zera."];
        }
    }

    private static void AddRequiredForActive(Dictionary<string, string[]> errors, string field, string? value, string message)
    {
        if (string.IsNullOrWhiteSpace(value))
        {
            errors.TryAdd(field, [message]);
        }
    }

    internal static List<ImageResponse> ToImageResponses(IEnumerable<ProductImage> images) =>
        images.OrderBy(i => i.SortOrder).Select(i => new ImageResponse(i.Id, ImageStorage.UrlFor(i.FileName))).ToList();

    private static ProductResponse ToResponse(Product p) =>
        new(
            p.Id,
            p.Name,
            p.Slug,
            p.Sku,
            p.ShortDescription,
            p.Description,
            p.PriceGross,
            p.VatRate,
            p.Stock,
            p.WeightGrams,
            p.LengthMm,
            p.WidthMm,
            p.HeightMm,
            p.ManufacturerName,
            p.ManufacturerAddress,
            p.ManufacturerContact,
            p.ResponsiblePerson,
            p.SafetyInfo,
            p.SeoTitle,
            p.SeoDescription,
            p.Status,
            p.IsNew,
            p.Categories.Select(c => c.Id).ToList(),
            ToImageResponses(p.Images),
            p.CreatedAt,
            p.UpdatedAt);
}
