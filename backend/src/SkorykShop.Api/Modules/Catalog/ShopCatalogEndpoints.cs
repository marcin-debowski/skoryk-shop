using Microsoft.EntityFrameworkCore;
using SkorykShop.Api.Data;

namespace SkorykShop.Api.Modules.Catalog;

/// <summary>
/// Publiczny katalog sklepu, bez logowania. Pokazuje tylko aktywne produkty i widoczne kategorie.
/// </summary>
public static class ShopCatalogEndpoints
{
    public const int DefaultPageSize = 24;
    public const int MaxPageSize = 48;
    public const int RelatedCount = 4;

    public record ShopCategory(
        Guid Id,
        string Name,
        string Slug,
        string? Description,
        string? ImageUrl,
        int ProductCount,
        string? SeoTitle,
        string? SeoDescription);

    public record ShopProductCard(
        Guid Id,
        string Name,
        string Slug,
        decimal PriceGross,
        bool InStock,
        bool IsNew,
        string? ImageUrl,
        string? CategoryName);

    public record ShopProductPage(List<ShopProductCard> Items, int TotalCount, int Page, int PageSize);

    public record ShopCategoryLink(string Name, string Slug);

    public record ShopImage(string Url);

    public record ShopProduct(
        Guid Id,
        string Name,
        string Slug,
        string Sku,
        string? ShortDescription,
        string? Description,
        decimal PriceGross,
        int VatRate,
        int Stock,
        bool InStock,
        bool IsNew,
        List<ShopImage> Images,
        List<ShopCategoryLink> Categories,
        string? ManufacturerName,
        string? ManufacturerAddress,
        string? ManufacturerContact,
        string? ResponsiblePerson,
        string? SafetyInfo,
        string? SeoTitle,
        string? SeoDescription);

    public static void MapShopCatalogEndpoints(this IEndpointRouteBuilder routes)
    {
        routes.MapGet("/api/categories", async (AppDbContext db) =>
        {
            var categories = await db.Categories
                .Where(c => c.IsVisible)
                .OrderBy(c => c.SortOrder)
                .ThenBy(c => c.Name)
                .Select(c => new
                {
                    Category = c,
                    ProductCount = db.Products.Count(p => p.Status == ProductStatus.Active && p.Categories.Any(pc => pc.Id == c.Id)),
                })
                .ToListAsync();
            return Results.Ok(categories.Select(x => ToShopCategory(x.Category, x.ProductCount)));
        });

        routes.MapGet("/api/categories/{slug}", async (string slug, AppDbContext db) =>
        {
            var category = await db.Categories.FirstOrDefaultAsync(c => c.Slug == slug && c.IsVisible);
            if (category is null)
            {
                return Results.NotFound();
            }
            var productCount = await ActiveProducts(db).CountAsync(p => p.Categories.Any(c => c.Id == category.Id));
            return Results.Ok(ToShopCategory(category, productCount));
        });

        routes.MapGet("/api/products", async (
            AppDbContext db,
            string? category,
            string? q,
            decimal? priceMin,
            decimal? priceMax,
            bool? inStock,
            bool? isNew,
            string? sort,
            int page = 1,
            int pageSize = DefaultPageSize) =>
        {
            page = Math.Max(page, 1);
            pageSize = Math.Clamp(pageSize, 1, MaxPageSize);

            var query = ActiveProducts(db);
            if (!string.IsNullOrWhiteSpace(category))
            {
                query = query.Where(p => p.Categories.Any(c => c.Slug == category && c.IsVisible));
            }
            if (!string.IsNullOrWhiteSpace(q))
            {
                var term = q.Trim().ToLower();
                query = query.Where(p =>
                    p.Name.ToLower().Contains(term)
                    || p.Sku.ToLower().Contains(term)
                    || (p.ShortDescription != null && p.ShortDescription.ToLower().Contains(term)));
            }
            if (priceMin is not null)
            {
                query = query.Where(p => p.PriceGross >= priceMin);
            }
            if (priceMax is not null)
            {
                query = query.Where(p => p.PriceGross <= priceMax);
            }
            if (inStock == true)
            {
                query = query.Where(p => p.Stock > 0);
            }
            if (isNew == true)
            {
                query = query.Where(p => p.IsNew);
            }

            query = sort switch
            {
                "price_asc" => query.OrderBy(p => p.PriceGross).ThenBy(p => p.Name),
                "price_desc" => query.OrderByDescending(p => p.PriceGross).ThenBy(p => p.Name),
                "name_asc" => query.OrderBy(p => p.Name),
                _ => query.OrderByDescending(p => p.CreatedAt).ThenBy(p => p.Id),
            };

            var totalCount = await query.CountAsync();
            var items = await ToCards(query.Skip((page - 1) * pageSize).Take(pageSize)).ToListAsync();
            return Results.Ok(new ShopProductPage(items, totalCount, page, pageSize));
        });

        routes.MapGet("/api/products/{slug}", async (string slug, AppDbContext db) =>
        {
            var product = await ActiveProducts(db)
                .Include(p => p.Images)
                .Include(p => p.Categories)
                .FirstOrDefaultAsync(p => p.Slug == slug);
            return product is null ? Results.NotFound() : Results.Ok(ToShopProduct(product));
        });

        routes.MapGet("/api/products/{id:guid}/related", async (Guid id, AppDbContext db) =>
        {
            var categoryIds = await db.Products
                .Where(p => p.Id == id)
                .SelectMany(p => p.Categories.Select(c => c.Id))
                .ToListAsync();
            var related = ActiveProducts(db)
                .Where(p => p.Id != id && p.Categories.Any(c => categoryIds.Contains(c.Id)))
                .OrderByDescending(p => p.CreatedAt)
                .Take(RelatedCount);
            return Results.Ok(await ToCards(related).ToListAsync());
        });
    }

    private static IQueryable<Product> ActiveProducts(AppDbContext db) =>
        db.Products.Where(p => p.Status == ProductStatus.Active);

    private static IQueryable<ShopProductCard> ToCards(IQueryable<Product> products) =>
        products.Select(p => new ShopProductCard(
            p.Id,
            p.Name,
            p.Slug,
            p.PriceGross,
            p.Stock > 0,
            p.IsNew,
            p.Images.OrderBy(i => i.SortOrder).Select(i => ImageStorage.RequestPath + "/" + i.FileName).FirstOrDefault(),
            p.Categories.Where(c => c.IsVisible).OrderBy(c => c.SortOrder).Select(c => c.Name).FirstOrDefault()));

    private static ShopCategory ToShopCategory(Category c, int productCount) =>
        new(
            c.Id,
            c.Name,
            c.Slug,
            c.Description,
            c.ImageFileName is null ? null : ImageStorage.UrlFor(c.ImageFileName),
            productCount,
            c.SeoTitle,
            c.SeoDescription);

    private static ShopProduct ToShopProduct(Product p) =>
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
            p.Stock > 0,
            p.IsNew,
            p.Images.OrderBy(i => i.SortOrder).Select(i => new ShopImage(ImageStorage.UrlFor(i.FileName))).ToList(),
            p.Categories.Where(c => c.IsVisible).OrderBy(c => c.SortOrder).Select(c => new ShopCategoryLink(c.Name, c.Slug)).ToList(),
            p.ManufacturerName,
            p.ManufacturerAddress,
            p.ManufacturerContact,
            p.ResponsiblePerson,
            p.SafetyInfo,
            p.SeoTitle,
            p.SeoDescription);
}
