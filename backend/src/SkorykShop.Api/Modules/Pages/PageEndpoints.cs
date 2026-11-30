using Microsoft.EntityFrameworkCore;
using SkorykShop.Api.Data;

namespace SkorykShop.Api.Modules.Pages;

public static class PageEndpoints
{
    public record PageLink(string Slug, string Title);

    public record PageResponse(string Slug, string Title, string Content, DateTimeOffset UpdatedAt);

    public static void MapPageEndpoints(this IEndpointRouteBuilder routes)
    {
        routes.MapGet("/api/pages", async (AppDbContext db) =>
            Results.Ok(await db.Pages
                .OrderBy(p => p.SortOrder)
                .Select(p => new PageLink(p.Slug, p.Title))
                .ToListAsync()));

        routes.MapGet("/api/pages/{slug}", async (string slug, AppDbContext db) =>
            await db.Pages.FirstOrDefaultAsync(p => p.Slug == slug) is { } page
                ? Results.Ok(new PageResponse(page.Slug, page.Title, page.Content, page.UpdatedAt))
                : Results.NotFound());
    }
}
