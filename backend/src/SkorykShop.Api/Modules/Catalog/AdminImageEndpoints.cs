using Microsoft.EntityFrameworkCore;
using SkorykShop.Api.Data;
using SkorykShop.Api.Modules.Identity;
using static SkorykShop.Api.Modules.Catalog.AdminProductEndpoints;

namespace SkorykShop.Api.Modules.Catalog;

/// <summary>
/// Zdjęcia produktów i kategorii. Formularze z plikami mają wyłączony antiforgery token:
/// ciasteczko admina ma <c>SameSite=Strict</c>, więc obca strona nie wyśle go w takim żądaniu.
/// </summary>
public static class AdminImageEndpoints
{
    public const int MaxImagesPerProduct = 20;

    public record ImageOrderRequest(List<Guid> ImageIds);

    public static void MapAdminImageEndpoints(this IEndpointRouteBuilder routes)
    {
        var products = routes.MapGroup("/api/admin/products/{productId:guid}/images")
            .RequireAuthorization(AppRoles.Admin);

        products.MapPost("/", async (Guid productId, IFormFileCollection files, AppDbContext db, ImageStorage storage) =>
        {
            var product = await db.Products.Include(p => p.Images).FirstOrDefaultAsync(p => p.Id == productId);
            if (product is null)
            {
                return Results.NotFound();
            }

            var error = files.Count == 0
                ? "Wybierz co najmniej jedno zdjęcie."
                : product.Images.Count + files.Count > MaxImagesPerProduct
                    ? $"Produkt może mieć najwyżej {MaxImagesPerProduct} zdjęć."
                    : await ValidateFilesAsync(files);
            if (error is not null)
            {
                return FilesError(error);
            }

            var nextOrder = product.Images.Count == 0 ? 0 : product.Images.Max(i => i.SortOrder) + 1;
            foreach (var file in files)
            {
                product.Images.Add(new ProductImage
                {
                    ProductId = product.Id,
                    FileName = await storage.SaveAsync(file),
                    SortOrder = nextOrder++,
                    CreatedAt = DateTimeOffset.UtcNow,
                });
            }
            await db.SaveChangesAsync();

            return Results.Ok(ToImageResponses(product.Images));
        }).DisableAntiforgery();

        products.MapDelete("/{imageId:guid}", async (Guid productId, Guid imageId, AppDbContext db, ImageStorage storage) =>
        {
            var images = await db.ProductImages.Where(i => i.ProductId == productId).OrderBy(i => i.SortOrder).ToListAsync();
            var image = images.Find(i => i.Id == imageId);
            if (image is null)
            {
                return Results.NotFound();
            }

            db.Remove(image);
            images.Remove(image);
            Renumber(images);
            await db.SaveChangesAsync();
            storage.Delete(image.FileName);

            return Results.Ok(ToImageResponses(images));
        });

        products.MapPut("/order", async (Guid productId, ImageOrderRequest request, AppDbContext db) =>
        {
            var images = await db.ProductImages.Where(i => i.ProductId == productId).ToListAsync();
            var ids = request.ImageIds ?? [];
            var sameSet = ids.Count == images.Count
                && ids.Distinct().Count() == ids.Count
                && images.All(i => ids.Contains(i.Id));
            if (!sameSet)
            {
                return Results.ValidationProblem(new Dictionary<string, string[]>
                {
                    ["imageIds"] = ["Lista musi zawierać każde zdjęcie produktu dokładnie raz."],
                });
            }

            foreach (var image in images)
            {
                image.SortOrder = ids.IndexOf(image.Id);
            }
            await db.SaveChangesAsync();

            return Results.Ok(ToImageResponses(images));
        });

        var categories = routes.MapGroup("/api/admin/categories/{categoryId:guid}/image")
            .RequireAuthorization(AppRoles.Admin);

        categories.MapPost("/", async (Guid categoryId, IFormFile? file, AppDbContext db, ImageStorage storage) =>
        {
            var category = await db.Categories.FindAsync(categoryId);
            if (category is null)
            {
                return Results.NotFound();
            }

            var error = file is null ? "Wybierz zdjęcie." : await ImageStorage.ValidateAsync(file);
            if (error is not null)
            {
                return FilesError(error);
            }

            var previous = category.ImageFileName;
            category.ImageFileName = await storage.SaveAsync(file!);
            category.UpdatedAt = DateTimeOffset.UtcNow;
            await db.SaveChangesAsync();
            storage.Delete(previous);

            return Results.Ok(AdminCategoryEndpoints.ToResponse(category));
        }).DisableAntiforgery();

        categories.MapDelete("/", async (Guid categoryId, AppDbContext db, ImageStorage storage) =>
        {
            var category = await db.Categories.FindAsync(categoryId);
            if (category is null)
            {
                return Results.NotFound();
            }

            var previous = category.ImageFileName;
            category.ImageFileName = null;
            category.UpdatedAt = DateTimeOffset.UtcNow;
            await db.SaveChangesAsync();
            storage.Delete(previous);

            return Results.Ok(AdminCategoryEndpoints.ToResponse(category));
        });
    }

    private static async Task<string?> ValidateFilesAsync(IFormFileCollection files)
    {
        foreach (var file in files)
        {
            if (await ImageStorage.ValidateAsync(file) is { } error)
            {
                return error;
            }
        }
        return null;
    }

    private static IResult FilesError(string message) =>
        Results.ValidationProblem(new Dictionary<string, string[]> { ["files"] = [message] });

    private static void Renumber(List<ProductImage> images)
    {
        for (var i = 0; i < images.Count; i++)
        {
            images[i].SortOrder = i;
        }
    }
}
