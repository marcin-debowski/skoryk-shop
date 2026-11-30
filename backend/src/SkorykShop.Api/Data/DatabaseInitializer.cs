using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using SkorykShop.Api.Modules.Identity;
using SkorykShop.Api.Modules.Pages;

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

        await SeedPagesAsync(provider.GetRequiredService<AppDbContext>());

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

    /// <summary>Dodaje brakujące strony informacyjne. Istniejących nie zmienia.</summary>
    private static async Task SeedPagesAsync(AppDbContext db)
    {
        var existing = await db.Pages.Select(p => p.Slug).ToListAsync();
        var order = 0;
        foreach (var (slug, title, content) in DefaultPages.All)
        {
            order++;
            if (!existing.Contains(slug))
            {
                db.Pages.Add(new Page { Slug = slug, Title = title, Content = content, SortOrder = order, UpdatedAt = DateTimeOffset.UtcNow });
            }
        }
        await db.SaveChangesAsync();
    }

    private static void EnsureSucceeded(IdentityResult result)
    {
        if (!result.Succeeded)
        {
            throw new InvalidOperationException(string.Join("; ", result.Errors.Select(e => e.Description)));
        }
    }
}
