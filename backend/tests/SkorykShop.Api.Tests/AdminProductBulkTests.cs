using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Http;
using SkorykShop.Api.Modules.Catalog;
using static SkorykShop.Api.Modules.Catalog.AdminCategoryEndpoints;
using static SkorykShop.Api.Modules.Catalog.AdminProductBulkEndpoints;
using static SkorykShop.Api.Modules.Catalog.AdminProductEndpoints;

namespace SkorykShop.Api.Tests;

public class AdminProductBulkTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    private const string Url = "/api/admin/products/bulk";

    [Fact]
    public async Task Status_ActivatesOnlyCompleteProducts()
    {
        var client = await factory.CreateAdminClientAsync();
        var complete = await CreateAsync(client, NewRequest() with { PriceGross = 10 });
        var withoutPrice = await CreateAsync(client, NewRequest());

        var response = await client.PostAsJsonAsync(
            Url,
            new BulkRequest([complete.Id, withoutPrice.Id], BulkAction.Status, ProductStatus.Active, null));

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var result = await response.Content.ReadFromJsonAsync<BulkResult>();
        Assert.Equal(1, result!.Updated);
        Assert.Equal([withoutPrice.Name], result.Skipped);
        Assert.Equal(ProductStatus.Active, (await GetAsync(client, complete.Id)).Status);
        Assert.Equal(ProductStatus.Draft, (await GetAsync(client, withoutPrice.Id)).Status);
    }

    [Fact]
    public async Task Status_SendsActionAsText()
    {
        var client = await factory.CreateAdminClientAsync();
        var product = await CreateAsync(client, NewRequest());

        var response = await client.PostAsJsonAsync(
            Url,
            new { productIds = new[] { product.Id }, action = "Status", status = "Archived" });

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal(ProductStatus.Archived, (await GetAsync(client, product.Id)).Status);
    }

    [Fact]
    public async Task AddCategories_KeepsExistingCategories()
    {
        var client = await factory.CreateAdminClientAsync();
        var first = await CreateCategoryAsync(client);
        var second = await CreateCategoryAsync(client);
        var product = await CreateAsync(client, NewRequest() with { CategoryIds = [first.Id] });

        var response = await client.PostAsJsonAsync(
            Url,
            new BulkRequest([product.Id], BulkAction.AddCategories, null, [first.Id, second.Id]));

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var categoryIds = (await GetAsync(client, product.Id)).CategoryIds;
        Assert.Equal(2, categoryIds.Count);
        Assert.Contains(second.Id, categoryIds);
    }

    [Fact]
    public async Task Delete_RemovesProducts()
    {
        var client = await factory.CreateAdminClientAsync();
        var first = await CreateAsync(client, NewRequest());
        var second = await CreateAsync(client, NewRequest());

        var response = await client.PostAsJsonAsync(Url, new BulkRequest([first.Id, second.Id], BulkAction.Delete, null, null));

        var result = await response.Content.ReadFromJsonAsync<BulkResult>();
        Assert.Equal(2, result!.Updated);
        Assert.Equal(HttpStatusCode.NotFound, (await client.GetAsync($"/api/admin/products/{first.Id}")).StatusCode);
    }

    [Fact]
    public async Task EmptySelection_ReturnsValidationError()
    {
        var client = await factory.CreateAdminClientAsync();

        var response = await client.PostAsJsonAsync(Url, new BulkRequest([], BulkAction.Delete, null, null));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var problem = await response.Content.ReadFromJsonAsync<HttpValidationProblemDetails>();
        Assert.Contains("productIds", problem!.Errors.Keys);
    }

    private static ProductRequest NewRequest()
    {
        var suffix = Guid.NewGuid().ToString("N")[..8];
        return new ProductRequest(
            $"Produkt {suffix}", $"produkt-{suffix}", $"SKU-{suffix}", null, null, 0, 23, 0,
            null, null, null, null, "Skoryk", "ul. Testowa 1, Warszawa", "kontakt@example.com", null, null, null, null,
            ProductStatus.Draft, false, []);
    }

    private static async Task<ProductResponse> CreateAsync(HttpClient client, ProductRequest request)
    {
        var response = await client.PostAsJsonAsync("/api/admin/products", request);
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<ProductResponse>())!;
    }

    private static async Task<ProductResponse> GetAsync(HttpClient client, Guid id) =>
        (await client.GetFromJsonAsync<ProductResponse>($"/api/admin/products/{id}"))!;

    private static async Task<CategoryResponse> CreateCategoryAsync(HttpClient client)
    {
        var suffix = Guid.NewGuid().ToString("N")[..8];
        var response = await client.PostAsJsonAsync(
            "/api/admin/categories",
            new CategoryRequest($"Kategoria {suffix}", $"kategoria-{suffix}", null, null, null, true));
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<CategoryResponse>())!;
    }
}
