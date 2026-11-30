using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Http;
using SkorykShop.Api.Modules.Catalog;
using static SkorykShop.Api.Modules.Catalog.AdminCategoryEndpoints;
using static SkorykShop.Api.Modules.Catalog.AdminProductEndpoints;

namespace SkorykShop.Api.Tests;

public class AdminProductTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    private const string Url = "/api/admin/products";

    [Fact]
    public async Task GetList_WithoutLogin_ReturnsUnauthorized()
    {
        var response = await factory.CreateClient().GetAsync(Url);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Create_ValidProduct_ReturnsCreatedAndCanBeFetched()
    {
        var client = await factory.CreateAdminClientAsync();
        var category = await CreateCategoryAsync(client);
        var request = NewRequest() with
        {
            PriceGross = 49.99m,
            VatRate = 8,
            Stock = 3,
            WeightGrams = 350,
            CategoryIds = [category.Id],
        };

        var response = await client.PostAsJsonAsync(Url, request);

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var created = await response.Content.ReadFromJsonAsync<ProductResponse>();
        Assert.Equal($"{Url}/{created!.Id}", response.Headers.Location?.ToString());

        var fetched = await client.GetFromJsonAsync<ProductResponse>($"{Url}/{created.Id}");
        Assert.Equal(request.Name, fetched!.Name);
        Assert.Equal(49.99m, fetched.PriceGross);
        Assert.Equal(8, fetched.VatRate);
        Assert.Equal(350, fetched.WeightGrams);
        Assert.Equal(ProductStatus.Draft, fetched.Status);
        Assert.Equal([category.Id], fetched.CategoryIds);
    }

    [Fact]
    public async Task Create_SendsStatusAsText()
    {
        var client = await factory.CreateAdminClientAsync();

        var response = await client.PostAsJsonAsync(Url, NewRequest());

        Assert.Contains("\"status\":\"Draft\"", await response.Content.ReadAsStringAsync());
    }

    [Fact]
    public async Task Create_WithTakenSku_ReturnsValidationError()
    {
        var client = await factory.CreateAdminClientAsync();
        var existing = await CreateAsync(client);

        var response = await client.PostAsJsonAsync(Url, NewRequest() with { Sku = existing.Sku });

        await AssertValidationErrorAsync(response, "sku");
    }

    [Theory]
    [InlineData(-1)]
    [InlineData(10.999)]
    [InlineData(100000000)]
    public async Task Create_WithInvalidPrice_ReturnsValidationError(decimal price)
    {
        var client = await factory.CreateAdminClientAsync();

        var response = await client.PostAsJsonAsync(Url, NewRequest() with { PriceGross = price });

        await AssertValidationErrorAsync(response, "priceGross");
    }

    [Fact]
    public async Task Create_WithInvalidVatRate_ReturnsValidationError()
    {
        var client = await factory.CreateAdminClientAsync();

        var response = await client.PostAsJsonAsync(Url, NewRequest() with { VatRate = 7 });

        await AssertValidationErrorAsync(response, "vatRate");
    }

    [Fact]
    public async Task Create_WithMissingCategory_ReturnsValidationError()
    {
        var client = await factory.CreateAdminClientAsync();

        var response = await client.PostAsJsonAsync(Url, NewRequest() with { CategoryIds = [Guid.NewGuid()] });

        await AssertValidationErrorAsync(response, "categoryIds");
    }

    [Fact]
    public async Task Create_ActiveWithoutManufacturer_ReturnsValidationError()
    {
        var client = await factory.CreateAdminClientAsync();

        var response = await client.PostAsJsonAsync(
            Url,
            NewRequest() with { Status = ProductStatus.Active, PriceGross = 10, ManufacturerName = null });

        await AssertValidationErrorAsync(response, "manufacturerName");
    }

    [Fact]
    public async Task Update_ReplacesCategories()
    {
        var client = await factory.CreateAdminClientAsync();
        var first = await CreateCategoryAsync(client);
        var second = await CreateCategoryAsync(client);
        var product = await CreateAsync(client, NewRequest() with { CategoryIds = [first.Id] });

        var response = await client.PutAsJsonAsync(
            $"{Url}/{product.Id}",
            NewRequest() with { Sku = product.Sku, CategoryIds = [second.Id] });

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var fetched = await client.GetFromJsonAsync<ProductResponse>($"{Url}/{product.Id}");
        Assert.Equal([second.Id], fetched!.CategoryIds);
    }

    [Fact]
    public async Task Delete_RemovesProductAndAllowsDeletingItsCategory()
    {
        var client = await factory.CreateAdminClientAsync();
        var category = await CreateCategoryAsync(client);
        var product = await CreateAsync(client, NewRequest() with { CategoryIds = [category.Id] });

        var response = await client.DeleteAsync($"{Url}/{product.Id}");

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await client.GetAsync($"{Url}/{product.Id}")).StatusCode);
        var deleteCategory = await client.DeleteAsync($"/api/admin/categories/{category.Id}");
        Assert.Equal(HttpStatusCode.NoContent, deleteCategory.StatusCode);
    }

    [Fact]
    public async Task GetList_FiltersBySearchStatusAndCategory()
    {
        var client = await factory.CreateAdminClientAsync();
        var category = await CreateCategoryAsync(client);
        var marker = Guid.NewGuid().ToString("N")[..8];
        var match = await CreateAsync(client, NewRequest() with
        {
            Name = $"Kubek {marker}",
            Status = ProductStatus.Active,
            PriceGross = 10,
            CategoryIds = [category.Id],
        });
        await CreateAsync(client, NewRequest() with { Name = $"Kubek {marker} szkic", CategoryIds = [category.Id] });
        await CreateAsync(client, NewRequest() with { Name = $"Kubek {marker} bez kategorii", Status = ProductStatus.Active, PriceGross = 10 });

        var page = await client.GetFromJsonAsync<ProductPage>(
            $"{Url}?search={marker.ToUpper()}&status=Active&categoryId={category.Id}");

        var item = Assert.Single(page!.Items);
        Assert.Equal(match.Id, item.Id);
        Assert.Equal(1, page.TotalCount);
        Assert.Equal([category.Name], item.Categories);
    }

    [Fact]
    public async Task GetList_ReturnsRequestedPage()
    {
        var client = await factory.CreateAdminClientAsync();
        var marker = Guid.NewGuid().ToString("N")[..8];
        for (var i = 0; i < 3; i++)
        {
            await CreateAsync(client, NewRequest() with { Name = $"Talerz {marker} {i}" });
        }

        var page = await client.GetFromJsonAsync<ProductPage>($"{Url}?search={marker}&page=2&pageSize=2");

        Assert.Single(page!.Items);
        Assert.Equal(3, page.TotalCount);
        Assert.Equal(2, page.Page);
        Assert.Equal(2, page.PageSize);
    }

    [Theory]
    [InlineData("low", "niski")]
    [InlineData("out", "brak")]
    public async Task GetList_FiltersByStock(string stock, string expected)
    {
        var client = await factory.CreateAdminClientAsync();
        var marker = Guid.NewGuid().ToString("N")[..8];
        await CreateAsync(client, NewRequest() with { Name = $"Kubek {marker} brak", Stock = 0 });
        await CreateAsync(client, NewRequest() with { Name = $"Kubek {marker} niski", Stock = 3 });
        await CreateAsync(client, NewRequest() with { Name = $"Kubek {marker} duzo", Stock = 50 });

        var page = await client.GetFromJsonAsync<ProductPage>($"{Url}?search={marker}&stock={stock}");

        var item = Assert.Single(page!.Items);
        Assert.EndsWith(expected, item.Name);
    }

    private static ProductRequest NewRequest()
    {
        var suffix = Guid.NewGuid().ToString("N")[..8];
        return new ProductRequest(
            Name: $"Produkt {suffix}",
            Slug: $"produkt-{suffix}",
            Sku: $"SKU-{suffix}",
            ShortDescription: null,
            Description: null,
            PriceGross: 0,
            VatRate: 23,
            Stock: 0,
            WeightGrams: null,
            LengthMm: null,
            WidthMm: null,
            HeightMm: null,
            ManufacturerName: "Skoryk",
            ManufacturerAddress: "ul. Testowa 1, 00-001 Warszawa",
            ManufacturerContact: "kontakt@example.com",
            ResponsiblePerson: null,
            SafetyInfo: null,
            SeoTitle: null,
            SeoDescription: null,
            Status: ProductStatus.Draft,
            IsNew: false,
            CategoryIds: []);
    }

    private static async Task<ProductResponse> CreateAsync(HttpClient client, ProductRequest? request = null)
    {
        var response = await client.PostAsJsonAsync(Url, request ?? NewRequest());
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<ProductResponse>())!;
    }

    private static async Task<CategoryResponse> CreateCategoryAsync(HttpClient client)
    {
        var suffix = Guid.NewGuid().ToString("N")[..8];
        var response = await client.PostAsJsonAsync(
            "/api/admin/categories",
            new CategoryRequest($"Kategoria {suffix}", $"kategoria-{suffix}", null, null, null, true));
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<CategoryResponse>())!;
    }

    private static async Task AssertValidationErrorAsync(HttpResponseMessage response, string field)
    {
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var problem = await response.Content.ReadFromJsonAsync<HttpValidationProblemDetails>();
        Assert.Contains(field, problem!.Errors.Keys);
    }
}
