using System.Text.RegularExpressions;
using Microsoft.EntityFrameworkCore;
using SkorykShop.Api.Data;
using SkorykShop.Api.Modules.Identity;

namespace SkorykShop.Api.Modules.Catalog;

public static partial class AdminCategoryEndpoints
{
    public record CategoryRequest(
        string Name,
        string Slug,
        string? Description,
        string? SeoTitle,
        string? SeoDescription,
        bool IsVisible);

    public record CategoryResponse(
        Guid Id,
        string Name,
        string Slug,
        string? Description,
        string? SeoTitle,
        string? SeoDescription,
        bool IsVisible,
        int SortOrder);

    public record ReorderRequest(List<Guid> CategoryIds);

    public static void MapAdminCategoryEndpoints(this IEndpointRouteBuilder routes)
    {
        var group = routes.MapGroup("/api/admin/categories").RequireAuthorization(AppRoles.Admin);

        group.MapGet("/", async (AppDbContext db) =>
        {
            var categories = await db.Categories
                .OrderBy(c => c.SortOrder)
                .ThenBy(c => c.Name)
                .ToListAsync();
            return Results.Ok(categories.Select(ToResponse));
        });

        group.MapGet("/{id:guid}", async (Guid id, AppDbContext db) =>
            await db.Categories.FindAsync(id) is { } category
                ? Results.Ok(ToResponse(category))
                : Results.NotFound());

        group.MapPost("/", async (CategoryRequest request, AppDbContext db) =>
        {
            var errors = await ValidateAsync(request, db, existingId: null);
            if (errors.Count > 0)
            {
                return Results.ValidationProblem(errors);
            }

            var lastSortOrder = await db.Categories.MaxAsync(c => (int?)c.SortOrder) ?? -1;
            var now = DateTimeOffset.UtcNow;
            var category = new Category
            {
                Name = request.Name.Trim(),
                Slug = request.Slug.Trim(),
                SortOrder = lastSortOrder + 1,
                CreatedAt = now,
            };
            Apply(category, request, now);

            db.Categories.Add(category);
            await db.SaveChangesAsync();
            return Results.Created($"/api/admin/categories/{category.Id}", ToResponse(category));
        });

        group.MapPut("/{id:guid}", async (Guid id, CategoryRequest request, AppDbContext db) =>
        {
            var category = await db.Categories.FindAsync(id);
            if (category is null)
            {
                return Results.NotFound();
            }

            var errors = await ValidateAsync(request, db, existingId: id);
            if (errors.Count > 0)
            {
                return Results.ValidationProblem(errors);
            }

            Apply(category, request, DateTimeOffset.UtcNow);
            await db.SaveChangesAsync();
            return Results.Ok(ToResponse(category));
        });

        group.MapDelete("/{id:guid}", async (Guid id, AppDbContext db) =>
        {
            var category = await db.Categories.FindAsync(id);
            if (category is null)
            {
                return Results.NotFound();
            }

            var productCount = await db.Products.CountAsync(p => p.Categories.Any(c => c.Id == id));
            if (productCount > 0)
            {
                return Results.Problem(
                    statusCode: StatusCodes.Status409Conflict,
                    title: "Kategoria ma przypisane produkty.",
                    detail: $"Kategoria ma przypisane produkty ({productCount}). Najpierw usuń je z tej kategorii.");
            }

            db.Categories.Remove(category);
            await db.SaveChangesAsync();
            return Results.NoContent();
        });

        group.MapPut("/order", async (ReorderRequest request, AppDbContext db) =>
        {
            var categories = await db.Categories.ToListAsync();
            var ids = request.CategoryIds ?? [];
            var sameSet = ids.Count == categories.Count
                && ids.Distinct().Count() == ids.Count
                && categories.All(c => ids.Contains(c.Id));
            if (!sameSet)
            {
                return Results.ValidationProblem(new Dictionary<string, string[]>
                {
                    ["categoryIds"] = ["Lista musi zawierać każdą kategorię dokładnie raz."],
                });
            }

            foreach (var category in categories)
            {
                category.SortOrder = ids.IndexOf(category.Id);
            }

            await db.SaveChangesAsync();
            return Results.NoContent();
        });
    }

    private static void Apply(Category category, CategoryRequest request, DateTimeOffset now)
    {
        category.Name = request.Name.Trim();
        category.Slug = request.Slug.Trim();
        category.Description = EmptyToNull(request.Description);
        category.SeoTitle = EmptyToNull(request.SeoTitle);
        category.SeoDescription = EmptyToNull(request.SeoDescription);
        category.IsVisible = request.IsVisible;
        category.UpdatedAt = now;
    }

    private static async Task<Dictionary<string, string[]>> ValidateAsync(
        CategoryRequest request, AppDbContext db, Guid? existingId)
    {
        var errors = new Dictionary<string, string[]>();
        var name = request.Name?.Trim();
        var slug = request.Slug?.Trim();

        if (string.IsNullOrEmpty(name))
        {
            errors["name"] = ["Podaj nazwę kategorii."];
        }
        else if (name.Length > Category.NameMaxLength)
        {
            errors["name"] = [$"Nazwa może mieć najwyżej {Category.NameMaxLength} znaków."];
        }

        if (string.IsNullOrEmpty(slug))
        {
            errors["slug"] = ["Podaj adres (slug)."];
        }
        else if (slug.Length > Category.SlugMaxLength || !SlugPattern().IsMatch(slug))
        {
            errors["slug"] = ["Adres może zawierać tylko małe litery a-z, cyfry i pojedyncze myślniki."];
        }
        else if (await db.Categories.AnyAsync(c => c.Slug == slug && c.Id != existingId))
        {
            errors["slug"] = ["Kategoria z takim adresem już istnieje."];
        }

        AddLengthError(errors, "description", request.Description, Category.DescriptionMaxLength);
        AddLengthError(errors, "seoTitle", request.SeoTitle, Category.SeoTitleMaxLength);
        AddLengthError(errors, "seoDescription", request.SeoDescription, Category.SeoDescriptionMaxLength);

        return errors;
    }

    private static void AddLengthError(Dictionary<string, string[]> errors, string field, string? value, int maxLength)
    {
        if (value?.Trim().Length > maxLength)
        {
            errors[field] = [$"Pole może mieć najwyżej {maxLength} znaków."];
        }
    }

    private static string? EmptyToNull(string? value) =>
        string.IsNullOrWhiteSpace(value) ? null : value.Trim();

    private static CategoryResponse ToResponse(Category c) =>
        new(c.Id, c.Name, c.Slug, c.Description, c.SeoTitle, c.SeoDescription, c.IsVisible, c.SortOrder);

    [GeneratedRegex("^[a-z0-9]+(?:-[a-z0-9]+)*$")]
    private static partial Regex SlugPattern();
}
