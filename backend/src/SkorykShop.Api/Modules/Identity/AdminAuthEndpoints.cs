using System.Security.Claims;
using Microsoft.AspNetCore.Identity;

namespace SkorykShop.Api.Modules.Identity;

public static class AdminAuthEndpoints
{
    public record LoginRequest(string Email, string Password);

    public record AdminResponse(string Email);

    public static void MapAdminAuthEndpoints(this IEndpointRouteBuilder routes)
    {
        var group = routes.MapGroup("/api/admin/auth");

        group.MapPost("/login", async (
            LoginRequest request,
            UserManager<AppUser> users,
            SignInManager<AppUser> signIn) =>
        {
            var user = await users.FindByEmailAsync(request.Email);
            if (user is null || !await users.IsInRoleAsync(user, AppRoles.Admin))
            {
                return Results.Unauthorized();
            }

            var result = await signIn.PasswordSignInAsync(user, request.Password, isPersistent: false, lockoutOnFailure: true);
            return result.Succeeded
                ? Results.Ok(new AdminResponse(user.Email!))
                : Results.Unauthorized();
        });

        group.MapPost("/logout", async (SignInManager<AppUser> signIn) =>
        {
            await signIn.SignOutAsync();
            return Results.NoContent();
        }).RequireAuthorization(AppRoles.Admin);

        group.MapGet("/me", (ClaimsPrincipal principal) =>
            Results.Ok(new AdminResponse(principal.FindFirstValue(ClaimTypes.Email) ?? principal.Identity!.Name!)))
            .RequireAuthorization(AppRoles.Admin);
    }
}
