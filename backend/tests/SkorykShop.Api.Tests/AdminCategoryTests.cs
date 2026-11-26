using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.DependencyInjection;
using SkorykShop.Api.Data;
using SkorykShop.Api.Modules.Catalog;
using static SkorykShop.Api.Modules.Catalog.AdminCategoryEndpoints;

namespace SkorykShop.Api.Tests;

public class AdminCategoryTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    private const string Url = "/api/admin/categories";

    [Fact]
    public async Task GetList_WithoutLogin_ReturnsUnauthorized()
    {
        var response = await factory.CreateClient().GetAsync(Url);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Create_ValidCategory_ReturnsCreatedAndCanBeFetched()
    {
        var client = await factory.CreateAdminClientAsync();
        var request = NewRequest() with { Description = "Opis", IsVisible = false };

        var response = await client.PostAsJsonAsync(Url, request);

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var created = await response.Content.ReadFromJsonAsync<CategoryResponse>();
        Assert.Equal($"{Url}/{created!.Id}", response.Headers.Location?.ToString());

        var fetched = await client.GetFromJsonAsync<CategoryResponse>($"{Url}/{created.Id}");
        Assert.Equal(request.Name, fetched!.Name);
        Assert.Equal(request.Slug, fetched.Slug);
        Assert.Equal("Opis", fetched.Description);
        Assert.False(fetched.IsVisible);
    }

    [Fact]
    public async Task Create_TrimsTextAndStoresEmptyFieldsAsNull()
    {
        var client = await factory.CreateAdminClientAsync();
        var request = NewRequest();
        request = request with { Name = $"  {request.Name}  ", Description = "   ", SeoTitle = "" };

        var response = await client.PostAsJsonAsync(Url, request);

        var created = await response.Content.ReadFromJsonAsync<CategoryResponse>();
        Assert.Equal(request.Name.Trim(), created!.Name);
        Assert.Null(created.Description);
        Assert.Null(created.SeoTitle);
    }

    [Fact]
    public async Task Create_AddsCategoryAtEndOfList()
    {
        var client = await factory.CreateAdminClientAsync();

        var first = await CreateAsync(client);
        var second = await CreateAsync(client);

        Assert.Equal(first.SortOrder + 1, second.SortOrder);
    }

    [Fact]
    public async Task Create_WithoutName_ReturnsValidationError()
    {
        var client = await factory.CreateAdminClientAsync();

        var response = await client.PostAsJsonAsync(Url, NewRequest() with { Name = "  " });

        await AssertValidationErrorAsync(response, "name");
    }

    [Theory]
    [InlineData("")]
    [InlineData("Kubki")]
    [InlineData("kubki_duze")]
    [InlineData("kubki--duze")]
    [InlineData("-kubki")]
    [InlineData("filiżanki")]
    public async Task Create_WithInvalidSlug_ReturnsValidationError(string slug)
    {
        var client = await factory.CreateAdminClientAsync();

        var response = await client.PostAsJsonAsync(Url, NewRequest() with { Slug = slug });

        await AssertValidationErrorAsync(response, "slug");
    }

    [Fact]
    public async Task Create_WithTakenSlug_ReturnsValidationError()
    {
        var client = await factory.CreateAdminClientAsync();
        var existing = await CreateAsync(client);

        var response = await client.PostAsJsonAsync(Url, NewRequest() with { Slug = existing.Slug });

        await AssertValidationErrorAsync(response, "slug");
    }

    [Fact]
    public async Task Create_WithTooLongSeoTitle_ReturnsValidationError()
    {
        var client = await factory.CreateAdminClientAsync();

        var response = await client.PostAsJsonAsync(Url, NewRequest() with { SeoTitle = new string('a', 71) });

        await AssertValidationErrorAsync(response, "seoTitle");
    }

    [Fact]
    public async Task Update_ChangesFieldsAndKeepsSortOrder()
    {
        var client = await factory.CreateAdminClientAsync();
        var category = await CreateAsync(client);
        var changes = NewRequest() with { Name = "Nowa nazwa", IsVisible = false };

        var response = await client.PutAsJsonAsync($"{Url}/{category.Id}", changes);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var updated = await response.Content.ReadFromJsonAsync<CategoryResponse>();
        Assert.Equal("Nowa nazwa", updated!.Name);
        Assert.Equal(changes.Slug, updated.Slug);
        Assert.False(updated.IsVisible);
        Assert.Equal(category.SortOrder, updated.SortOrder);
    }

    [Fact]
    public async Task Update_KeepingOwnSlug_Succeeds()
    {
        var client = await factory.CreateAdminClientAsync();
        var category = await CreateAsync(client);

        var response = await client.PutAsJsonAsync(
            $"{Url}/{category.Id}",
            NewRequest() with { Slug = category.Slug });

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Fact]
    public async Task Update_WithSlugOfOtherCategory_ReturnsValidationError()
    {
        var client = await factory.CreateAdminClientAsync();
        var first = await CreateAsync(client);
        var second = await CreateAsync(client);

        var response = await client.PutAsJsonAsync(
            $"{Url}/{second.Id}",
            NewRequest() with { Slug = first.Slug });

        await AssertValidationErrorAsync(response, "slug");
    }

    [Fact]
    public async Task Update_MissingCategory_ReturnsNotFound()
    {
        var client = await factory.CreateAdminClientAsync();

        var response = await client.PutAsJsonAsync($"{Url}/{Guid.NewGuid()}", NewRequest());

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task Delete_RemovesCategory()
    {
        var client = await factory.CreateAdminClientAsync();
        var category = await CreateAsync(client);

        var response = await client.DeleteAsync($"{Url}/{category.Id}");

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        var afterDelete = await client.GetAsync($"{Url}/{category.Id}");
        Assert.Equal(HttpStatusCode.NotFound, afterDelete.StatusCode);
    }

    [Fact]
    public async Task Delete_CategoryWithProducts_ReturnsConflict()
    {
        var client = await factory.CreateAdminClientAsync();
        var category = await CreateAsync(client);
        await using (var scope = factory.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var suffix = Guid.NewGuid().ToString("N")[..8];
            var product = new Product { Name = "Kubek", Slug = $"kubek-{suffix}", Sku = $"SKU-{suffix}" };
            product.Categories.Add(await db.Categories.FindAsync(category.Id) ?? throw new InvalidOperationException());
            db.Products.Add(product);
            await db.SaveChangesAsync();
        }

        var response = await client.DeleteAsync($"{Url}/{category.Id}");

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        var problem = await response.Content.ReadFromJsonAsync<ProblemDetails>();
        Assert.Contains("(1)", problem!.Detail);
        var stillThere = await client.GetAsync($"{Url}/{category.Id}");
        Assert.Equal(HttpStatusCode.OK, stillThere.StatusCode);
    }

    [Fact]
    public async Task Reorder_SetsOrderFromList()
    {
        var client = await factory.CreateAdminClientAsync();
        await CreateAsync(client);
        await CreateAsync(client);
        var before = await GetListAsync(client);
        var reversedIds = before.Select(c => c.Id).Reverse().ToList();

        var response = await client.PutAsJsonAsync($"{Url}/order", new ReorderRequest(reversedIds));

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        var after = await GetListAsync(client);
        Assert.Equal(reversedIds, after.Select(c => c.Id));
    }

    [Fact]
    public async Task Reorder_WithIncompleteList_ReturnsValidationError()
    {
        var client = await factory.CreateAdminClientAsync();
        await CreateAsync(client);
        await CreateAsync(client);
        var ids = (await GetListAsync(client)).Select(c => c.Id).Skip(1).ToList();

        var response = await client.PutAsJsonAsync($"{Url}/order", new ReorderRequest(ids));

        await AssertValidationErrorAsync(response, "categoryIds");
    }

    private static CategoryRequest NewRequest()
    {
        var suffix = Guid.NewGuid().ToString("N")[..8];
        return new CategoryRequest($"Kategoria {suffix}", $"kategoria-{suffix}", null, null, null, true);
    }

    private static async Task<CategoryResponse> CreateAsync(HttpClient client)
    {
        var response = await client.PostAsJsonAsync(Url, NewRequest());
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<CategoryResponse>())!;
    }

    private static async Task<List<CategoryResponse>> GetListAsync(HttpClient client) =>
        (await client.GetFromJsonAsync<List<CategoryResponse>>(Url))!;

    private static async Task AssertValidationErrorAsync(HttpResponseMessage response, string field)
    {
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var problem = await response.Content.ReadFromJsonAsync<HttpValidationProblemDetails>();
        Assert.Contains(field, problem!.Errors.Keys);
    }
}
