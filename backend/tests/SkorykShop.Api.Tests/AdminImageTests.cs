using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Http;
using SkorykShop.Api.Modules.Catalog;
using static SkorykShop.Api.Modules.Catalog.AdminCategoryEndpoints;
using static SkorykShop.Api.Modules.Catalog.AdminProductEndpoints;

namespace SkorykShop.Api.Tests;

public class AdminImageTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    /// <summary>Najmniejszy poprawny nagłówek PNG. Serwer sprawdza tylko pierwsze bajty.</summary>
    private static readonly byte[] Png = [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0, 0, 0, 0x0D];

    [Fact]
    public async Task Upload_SavesFilesInOrderAndServesThem()
    {
        var client = await factory.CreateAdminClientAsync();
        var product = await CreateProductAsync(client);

        var response = await client.PostAsync(ImagesUrl(product.Id), Files(("a.png", Png), ("b.png", Png)));

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var images = (await response.Content.ReadFromJsonAsync<List<ImageResponse>>())!;
        Assert.Equal(2, images.Count);
        Assert.All(images, image => Assert.StartsWith("/uploads/", image.Url));
        Assert.EndsWith(".png", images[0].Url);

        var file = await client.GetAsync(images[0].Url);
        Assert.Equal(HttpStatusCode.OK, file.StatusCode);
        Assert.Equal(Png, await file.Content.ReadAsByteArrayAsync());

        var fetched = await client.GetFromJsonAsync<ProductResponse>($"/api/admin/products/{product.Id}");
        Assert.Equal(images.Select(i => i.Id), fetched!.Images.Select(i => i.Id));
    }

    [Fact]
    public async Task Upload_FileThatIsNotAnImage_ReturnsValidationError()
    {
        var client = await factory.CreateAdminClientAsync();
        var product = await CreateProductAsync(client);

        var response = await client.PostAsync(ImagesUrl(product.Id), Files(("zdjecie.png", "<script>"u8.ToArray())));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var problem = await response.Content.ReadFromJsonAsync<HttpValidationProblemDetails>();
        Assert.Contains("files", problem!.Errors.Keys);
    }

    [Fact]
    public async Task Upload_WithoutLogin_ReturnsUnauthorized()
    {
        var response = await factory.CreateClient().PostAsync(ImagesUrl(Guid.NewGuid()), Files(("a.png", Png)));

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Reorder_ChangesMainImage()
    {
        var client = await factory.CreateAdminClientAsync();
        var product = await CreateProductAsync(client);
        var images = await UploadAsync(client, product.Id, 3);
        var reversed = images.Select(i => i.Id).Reverse().ToList();

        var response = await client.PutAsJsonAsync($"{ImagesUrl(product.Id)}/order", new AdminImageEndpoints.ImageOrderRequest(reversed));

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var list = await client.GetFromJsonAsync<ProductPage>($"/api/admin/products?search={product.Sku}");
        Assert.Equal(images[2].Url, Assert.Single(list!.Items).ImageUrl);
    }

    [Fact]
    public async Task Delete_RemovesFileAndRenumbersImages()
    {
        var client = await factory.CreateAdminClientAsync();
        var product = await CreateProductAsync(client);
        var images = await UploadAsync(client, product.Id, 2);

        var response = await client.DeleteAsync($"{ImagesUrl(product.Id)}/{images[0].Id}");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var left = (await response.Content.ReadFromJsonAsync<List<ImageResponse>>())!;
        Assert.Equal(images[1].Id, Assert.Single(left).Id);
        Assert.False(File.Exists(Path.Combine(factory.UploadsPath, Path.GetFileName(images[0].Url))));
    }

    [Fact]
    public async Task DeleteProduct_RemovesItsFiles()
    {
        var client = await factory.CreateAdminClientAsync();
        var product = await CreateProductAsync(client);
        var images = await UploadAsync(client, product.Id, 1);

        await client.DeleteAsync($"/api/admin/products/{product.Id}");

        Assert.False(File.Exists(Path.Combine(factory.UploadsPath, Path.GetFileName(images[0].Url))));
    }

    [Fact]
    public async Task CategoryImage_CanBeSetAndRemoved()
    {
        var client = await factory.CreateAdminClientAsync();
        var suffix = Guid.NewGuid().ToString("N")[..8];
        var created = await client.PostAsJsonAsync(
            "/api/admin/categories",
            new CategoryRequest($"Kategoria {suffix}", $"kategoria-{suffix}", null, null, null, true));
        var category = (await created.Content.ReadFromJsonAsync<CategoryResponse>())!;

        var content = new MultipartFormDataContent { { ImageContent(Png), "file", "kategoria.png" } };
        var upload = await client.PostAsync($"/api/admin/categories/{category.Id}/image", content);
        var withImage = (await upload.Content.ReadFromJsonAsync<CategoryResponse>())!;
        var remove = await client.DeleteAsync($"/api/admin/categories/{category.Id}/image");
        var withoutImage = (await remove.Content.ReadFromJsonAsync<CategoryResponse>())!;

        Assert.Equal(HttpStatusCode.OK, upload.StatusCode);
        Assert.StartsWith("/uploads/", withImage.ImageUrl);
        Assert.Null(withoutImage.ImageUrl);
    }

    private static string ImagesUrl(Guid productId) => $"/api/admin/products/{productId}/images";

    private static async Task<List<ImageResponse>> UploadAsync(HttpClient client, Guid productId, int count)
    {
        var files = Enumerable.Range(0, count).Select(i => ($"{i}.png", Png)).ToArray();
        var response = await client.PostAsync(ImagesUrl(productId), Files(files));
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<List<ImageResponse>>())!;
    }

    private static MultipartFormDataContent Files(params (string Name, byte[] Bytes)[] files)
    {
        var content = new MultipartFormDataContent();
        foreach (var (name, bytes) in files)
        {
            content.Add(ImageContent(bytes), "files", name);
        }
        return content;
    }

    private static ByteArrayContent ImageContent(byte[] bytes)
    {
        var content = new ByteArrayContent(bytes);
        content.Headers.ContentType = new MediaTypeHeaderValue("image/png");
        return content;
    }

    private static async Task<ProductResponse> CreateProductAsync(HttpClient client)
    {
        var suffix = Guid.NewGuid().ToString("N")[..8];
        var request = new ProductRequest(
            $"Produkt {suffix}", $"produkt-{suffix}", $"SKU-{suffix}", null, null, 0, 23, 0,
            null, null, null, null, null, null, null, null, null, null, null,
            ProductStatus.Draft, false, []);
        var response = await client.PostAsJsonAsync("/api/admin/products", request);
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<ProductResponse>())!;
    }
}
