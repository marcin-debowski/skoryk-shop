using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
using SkorykShop.Api.Data;
using SkorykShop.Api.Modules.Identity;

namespace SkorykShop.Api.Modules.Catalog;

/// <summary>Akcje na wielu zaznaczonych produktach naraz.</summary>
public static class AdminProductBulkEndpoints
{
    public const int MaxProducts = 100;

    [JsonConverter(typeof(JsonStringEnumConverter<BulkAction>))]
    public enum BulkAction
    {
        Status,
        AddCategories,
        Delete,
    }

    /// <param name="Status">Nowy status, dla akcji <see cref="BulkAction.Status"/>.</param>
    /// <param name="CategoryIds">Kategorie do dopisania, dla akcji <see cref="BulkAction.AddCategories"/>.</param>
    public record BulkRequest(List<Guid> ProductIds, BulkAction Action, ProductStatus? Status, List<Guid>? CategoryIds);

    /// <param name="Updated">Liczba zmienionych (albo usuniętych) produktów.</param>
    /// <param name="Skipped">Nazwy produktów, których nie dało się aktywować, bo brakuje im ceny albo danych GPSR.</param>
    public record BulkResult(int Updated, List<string> Skipped);

    public static void MapAdminProductBulkEndpoints(this IEndpointRouteBuilder routes)
    {
        routes.MapPost("/api/admin/products/bulk", async (BulkRequest request, AppDbContext db, ImageStorage storage) =>
        {
            var ids = (request.ProductIds ?? []).Distinct().ToList();
            var errors = new Dictionary<string, string[]>();
            if (ids.Count == 0 || ids.Count > MaxProducts)
            {
                errors["productIds"] = [$"Zaznacz od 1 do {MaxProducts} produktów."];
            }
            if (!Enum.IsDefined(request.Action))
            {
                errors["action"] = ["Nieznana akcja."];
            }
            if (request.Action == BulkAction.Status && (request.Status is null || !Enum.IsDefined(request.Status.Value)))
            {
                errors["status"] = ["Wybierz status."];
            }

            var categoryIds = (request.CategoryIds ?? []).Distinct().ToList();
            var categories = await db.Categories.Where(c => categoryIds.Contains(c.Id)).ToListAsync();
            if (request.Action == BulkAction.AddCategories && (categoryIds.Count == 0 || categories.Count != categoryIds.Count))
            {
                errors["categoryIds"] = ["Wybierz istniejące kategorie."];
            }
            if (errors.Count > 0)
            {
                return Results.ValidationProblem(errors);
            }

            var products = await db.Products
                .Include(p => p.Categories)
                .Include(p => p.Images)
                .Where(p => ids.Contains(p.Id))
                .ToListAsync();
            var now = DateTimeOffset.UtcNow;
            var skipped = new List<string>();

            switch (request.Action)
            {
                case BulkAction.Status:
                    foreach (var product in products)
                    {
                        if (request.Status == ProductStatus.Active && !AdminProductEndpoints.CanBeActive(product))
                        {
                            skipped.Add(product.Name);
                            continue;
                        }
                        product.Status = request.Status!.Value;
                        product.UpdatedAt = now;
                    }
                    break;

                case BulkAction.AddCategories:
                    foreach (var product in products)
                    {
                        product.Categories.AddRange(categories.Where(c => !product.Categories.Contains(c)));
                        product.UpdatedAt = now;
                    }
                    break;

                case BulkAction.Delete:
                    db.Products.RemoveRange(products);
                    break;
            }

            await db.SaveChangesAsync();

            if (request.Action == BulkAction.Delete)
            {
                foreach (var image in products.SelectMany(p => p.Images))
                {
                    storage.Delete(image.FileName);
                }
            }

            return Results.Ok(new BulkResult(products.Count - skipped.Count, skipped));
        }).RequireAuthorization(AppRoles.Admin);
    }
}
