using System.Xml.Linq;
using Microsoft.EntityFrameworkCore;
using SkorykShop.Api.Data;
using SkorykShop.Api.Modules.Catalog;

namespace SkorykShop.Api.Modules.Seo;

/// <summary>
/// <c>/sitemap.xml</c> i <c>/robots.txt</c>. Serwer sklepu (Angular SSR) przekazuje te adresy do API.
/// Adres sklepu bierzemy z <c>Shop:BaseUrl</c>, a gdy go brak, z nagłówka Host żądania.
/// </summary>
public static class SeoEndpoints
{
    private static readonly XNamespace SitemapNamespace = "http://www.sitemaps.org/schemas/sitemap/0.9";

    public static void MapSeoEndpoints(this IEndpointRouteBuilder routes)
    {
        routes.MapGet("/sitemap.xml", async (HttpRequest request, IConfiguration configuration, AppDbContext db) =>
        {
            var baseUrl = BaseUrl(request, configuration);
            var categories = await db.Categories
                .Where(c => c.IsVisible)
                .OrderBy(c => c.SortOrder)
                .Select(c => new { c.Slug, c.UpdatedAt })
                .ToListAsync();
            var products = await db.Products
                .Where(p => p.Status == ProductStatus.Active)
                .OrderBy(p => p.Name)
                .Select(p => new { p.Slug, p.UpdatedAt })
                .ToListAsync();
            var pages = await db.Pages
                .OrderBy(p => p.SortOrder)
                .Select(p => new { p.Slug, p.UpdatedAt })
                .ToListAsync();

            var urls = new List<XElement> { Url($"{baseUrl}/", null) };
            urls.AddRange(categories.Select(c => Url($"{baseUrl}/kategoria/{c.Slug}", c.UpdatedAt)));
            urls.AddRange(products.Select(p => Url($"{baseUrl}/produkt/{p.Slug}", p.UpdatedAt)));
            urls.AddRange(pages.Select(p => Url($"{baseUrl}/{p.Slug}", p.UpdatedAt)));

            var document = new XDocument(new XDeclaration("1.0", "utf-8", null), new XElement(SitemapNamespace + "urlset", urls));
            return Results.Text(document.Declaration + "\n" + document.Root, "application/xml");
        });

        routes.MapGet("/robots.txt", (HttpRequest request, IConfiguration configuration) =>
            Results.Text(
                $"""
                User-agent: *
                Disallow: /admin
                Disallow: /api/
                Disallow: /szukaj

                Sitemap: {BaseUrl(request, configuration)}/sitemap.xml

                """,
                "text/plain"));
    }

    private static XElement Url(string location, DateTimeOffset? lastModified)
    {
        var url = new XElement(SitemapNamespace + "url", new XElement(SitemapNamespace + "loc", location));
        if (lastModified is not null)
        {
            url.Add(new XElement(SitemapNamespace + "lastmod", lastModified.Value.UtcDateTime.ToString("yyyy-MM-dd")));
        }
        return url;
    }

    private static string BaseUrl(HttpRequest request, IConfiguration configuration) =>
        (configuration["Shop:BaseUrl"] ?? $"{request.Scheme}://{request.Host}").TrimEnd('/');
}
