using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.DependencyInjection;
using SkorykShop.Api.Modules.Identity;

namespace SkorykShop.Api.Tests;

public class AdminAuthTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    [Fact]
    public async Task Me_WithoutLogin_ReturnsUnauthorized()
    {
        var response = await factory.CreateClient().GetAsync("/api/admin/auth/me");

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Login_WithWrongPassword_ReturnsUnauthorized()
    {
        var response = await Login(factory.CreateClient(), ApiFactory.AdminEmail, "wrong-password");

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Login_WithAdminCredentials_AllowsMeUntilLogout()
    {
        var client = factory.CreateClient();

        var login = await Login(client, ApiFactory.AdminEmail, ApiFactory.AdminPassword);
        Assert.Equal(HttpStatusCode.OK, login.StatusCode);

        var me = await client.GetFromJsonAsync<AdminAuthEndpoints.AdminResponse>("/api/admin/auth/me");
        Assert.Equal(ApiFactory.AdminEmail, me!.Email);

        var logout = await client.PostAsync("/api/admin/auth/logout", null);
        Assert.Equal(HttpStatusCode.NoContent, logout.StatusCode);

        var afterLogout = await client.GetAsync("/api/admin/auth/me");
        Assert.Equal(HttpStatusCode.Unauthorized, afterLogout.StatusCode);
    }

    [Fact]
    public async Task Login_WithNonAdminUser_ReturnsUnauthorized()
    {
        const string email = "customer@example.com";
        const string password = "test-customer-password";
        await using (var scope = factory.Services.CreateAsyncScope())
        {
            var users = scope.ServiceProvider.GetRequiredService<UserManager<AppUser>>();
            var created = await users.CreateAsync(new AppUser { UserName = email, Email = email }, password);
            Assert.True(created.Succeeded);
        }

        var response = await Login(factory.CreateClient(), email, password);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    private static Task<HttpResponseMessage> Login(HttpClient client, string email, string password) =>
        client.PostAsJsonAsync("/api/admin/auth/login", new AdminAuthEndpoints.LoginRequest(email, password));
}
