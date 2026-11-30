using System.Net;
using System.Net.Http.Json;
using SkorykShop.Api.Modules.Catalog;
using static SkorykShop.Api.Modules.Catalog.AdminCategoryEndpoints;
using static SkorykShop.Api.Modules.Catalog.AdminProductEndpoints;
using static SkorykShop.Api.Modules.Catalog.ShopCatalogEndpoints;
using static SkorykShop.Api.Modules.Pages.PageEndpoints;

namespace SkorykShop.Api.Tests;

public class ShopCatalogTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    [Fact]
    public async Task Products_ShowsOnlyActiveProductsWithoutLogin()
    {
        var admin = await factory.CreateAdminClientAsync();
        var marker = Marker();
        await CreateProductAsync(admin, NewProduct($"Kubek {marker} aktywny", ProductStatus.Active));
        await CreateProductAsync(admin, NewProduct($"Kubek {marker} szkic", ProductStatus.Draft));
        await CreateProductAsync(admin, NewProduct($"Kubek {marker} ukryty", ProductStatus.Archived));

        var page = await factory.CreateClient().GetFromJsonAsync<ShopProductPage>($"/api/products?q={marker}");

        Assert.Equal($"Kubek {marker} aktywny", Assert.Single(page!.Items).Name);
    }

    [Fact]
    public async Task Products_FiltersByCategoryPriceAndStockAndSorts()
    {
        var admin = await factory.CreateAdminClientAsync();
        var category = await CreateCategoryAsync(admin, isVisible: true);
        var marker = Marker();
        await CreateProductAsync(admin, NewProduct($"A {marker}", ProductStatus.Active) with { PriceGross = 30, Stock = 1, CategoryIds = [category.Id] });
        await CreateProductAsync(admin, NewProduct($"B {marker}", ProductStatus.Active) with { PriceGross = 20, Stock = 1, CategoryIds = [category.Id] });
        await CreateProductAsync(admin, NewProduct($"C {marker}", ProductStatus.Active) with { PriceGross = 25, Stock = 0, CategoryIds = [category.Id] });
        await CreateProductAsync(admin, NewProduct($"D {marker}", ProductStatus.Active) with { PriceGross = 99, Stock = 1, CategoryIds = [category.Id] });
        await CreateProductAsync(admin, NewProduct($"E {marker}", ProductStatus.Active) with { PriceGross = 25, Stock = 1 });

        var page = await factory.CreateClient().GetFromJsonAsync<ShopProductPage>(
            $"/api/products?category={category.Slug}&priceMin=10&priceMax=50.5&inStock=true&sort=price_asc");

        Assert.Equal([$"B {marker}", $"A {marker}"], page!.Items.Select(p => p.Name));
        Assert.All(page.Items, p => Assert.Equal(category.Name, p.CategoryName));
    }

    [Fact]
    public async Task Product_BySlug_ReturnsDetailsOnlyForActiveProduct()
    {
        var admin = await factory.CreateAdminClientAsync();
        var active = await CreateProductAsync(admin, NewProduct($"Kubek {Marker()}", ProductStatus.Active));
        var draft = await CreateProductAsync(admin, NewProduct($"Kubek {Marker()}", ProductStatus.Draft));
        var shop = factory.CreateClient();

        var product = await shop.GetFromJsonAsync<ShopProduct>($"/api/products/{active.Slug}");
        var missing = await shop.GetAsync($"/api/products/{draft.Slug}");

        Assert.Equal("Skoryk", product!.ManufacturerName);
        Assert.True(product.InStock);
        Assert.Equal(HttpStatusCode.NotFound, missing.StatusCode);
    }

    [Fact]
    public async Task Related_ReturnsOtherProductsFromSameCategory()
    {
        var admin = await factory.CreateAdminClientAsync();
        var category = await CreateCategoryAsync(admin, isVisible: true);
        var product = await CreateProductAsync(admin, NewProduct($"Kubek {Marker()}", ProductStatus.Active) with { CategoryIds = [category.Id] });
        var other = await CreateProductAsync(admin, NewProduct($"Kubek {Marker()}", ProductStatus.Active) with { CategoryIds = [category.Id] });
        await CreateProductAsync(admin, NewProduct($"Talerz {Marker()}", ProductStatus.Active));

        var related = await factory.CreateClient().GetFromJsonAsync<List<ShopProductCard>>($"/api/products/{product.Id}/related");

        Assert.Equal(other.Id, Assert.Single(related!).Id);
    }

    [Fact]
    public async Task Categories_HidesInvisibleAndCountsActiveProducts()
    {
        var admin = await factory.CreateAdminClientAsync();
        var visible = await CreateCategoryAsync(admin, isVisible: true);
        var hidden = await CreateCategoryAsync(admin, isVisible: false);
        await CreateProductAsync(admin, NewProduct($"Kubek {Marker()}", ProductStatus.Active) with { CategoryIds = [visible.Id] });
        await CreateProductAsync(admin, NewProduct($"Kubek {Marker()}", ProductStatus.Draft) with { CategoryIds = [visible.Id] });
        var shop = factory.CreateClient();

        var categories = (await shop.GetFromJsonAsync<List<ShopCategory>>("/api/categories"))!;
        var hiddenResponse = await shop.GetAsync($"/api/categories/{hidden.Slug}");

        Assert.Equal(1, categories.Single(c => c.Id == visible.Id).ProductCount);
        Assert.DoesNotContain(categories, c => c.Id == hidden.Id);
        Assert.Equal(HttpStatusCode.NotFound, hiddenResponse.StatusCode);
    }

    [Fact]
    public async Task Pages_AreCreatedAtStartup()
    {
        var shop = factory.CreateClient();

        var links = await shop.GetFromJsonAsync<List<PageLink>>("/api/pages");
        var terms = await shop.GetFromJsonAsync<PageResponse>("/api/pages/regulamin");
        var missing = await shop.GetAsync("/api/pages/nie-ma");

        Assert.Equal(5, links!.Count);
        Assert.Equal("Regulamin", terms!.Title);
        Assert.StartsWith("## Postanowienia ogólne", terms.Content);
        Assert.Equal(HttpStatusCode.NotFound, missing.StatusCode);
    }

    [Fact]
    public async Task Sitemap_ListsActiveProductsAndPages()
    {
        var admin = await factory.CreateAdminClientAsync();
        var active = await CreateProductAsync(admin, NewProduct($"Kubek {Marker()}", ProductStatus.Active));
        var draft = await CreateProductAsync(admin, NewProduct($"Kubek {Marker()}", ProductStatus.Draft));

        var sitemap = await factory.CreateClient().GetStringAsync("/sitemap.xml");
        var robots = await factory.CreateClient().GetStringAsync("/robots.txt");

        Assert.Contains($"/produkt/{active.Slug}</loc>", sitemap);
        Assert.DoesNotContain(draft.Slug, sitemap);
        Assert.Contains("/regulamin</loc>", sitemap);
        Assert.Contains("Sitemap: http://localhost/sitemap.xml", robots);
    }

    private static string Marker() => Guid.NewGuid().ToString("N")[..8];

    private static ProductRequest NewProduct(string name, ProductStatus status)
    {
        var suffix = Marker();
        return new ProductRequest(
            name, $"produkt-{suffix}", $"SKU-{suffix}", "Krótki opis", null, 49, 23, 5,
            null, null, null, null, "Skoryk", "ul. Testowa 1, Warszawa", "kontakt@example.com", null, null, null, null,
            status, false, []);
    }

    private static async Task<ProductResponse> CreateProductAsync(HttpClient client, ProductRequest request)
    {
        var response = await client.PostAsJsonAsync("/api/admin/products", request);
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<ProductResponse>())!;
    }

    private static async Task<CategoryResponse> CreateCategoryAsync(HttpClient client, bool isVisible)
    {
        var suffix = Marker();
        var response = await client.PostAsJsonAsync(
            "/api/admin/categories",
            new CategoryRequest($"Kategoria {suffix}", $"kategoria-{suffix}", null, null, null, isVisible));
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<CategoryResponse>())!;
    }
}
