using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using SkorykShop.Api.Modules.Identity;

namespace SkorykShop.Api.Data;

public static class DatabaseInitializer
{
    public static async Task InitializeAsync(IServiceProvider services, IHostEnvironment environment, IConfiguration configuration)
    {
        await using var scope = services.CreateAsyncScope();
        var provider = scope.ServiceProvider;

        // Na produkcji migracje uruchamia wdrożenie, a nie start aplikacji.
        if (environment.IsDevelopment())
        {
            await provider.GetRequiredService<AppDbContext>().Database.MigrateAsync();
        }

        var email = configuration["Admin:Email"];
        var password = configuration["Admin:Password"];
        if (string.IsNullOrWhiteSpace(email) || string.IsNullOrWhiteSpace(password))
        {
            return;
        }

        var roles = provider.GetRequiredService<RoleManager<IdentityRole<Guid>>>();
        if (!await roles.RoleExistsAsync(AppRoles.Admin))
        {
            EnsureSucceeded(await roles.CreateAsync(new IdentityRole<Guid>(AppRoles.Admin)));
        }

        var users = provider.GetRequiredService<UserManager<AppUser>>();
        var admin = await users.FindByEmailAsync(email);
        if (admin is null)
        {
            admin = new AppUser { UserName = email, Email = email, EmailConfirmed = true };
            EnsureSucceeded(await users.CreateAsync(admin, password));
        }

        if (!await users.IsInRoleAsync(admin, AppRoles.Admin))
        {
            EnsureSucceeded(await users.AddToRoleAsync(admin, AppRoles.Admin));
        }
    }

    private static void EnsureSucceeded(IdentityResult result)
    {
        if (!result.Succeeded)
        {
            throw new InvalidOperationException(string.Join("; ", result.Errors.Select(e => e.Description)));
        }
    }
}
