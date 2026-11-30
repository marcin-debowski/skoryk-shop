using System.Text.RegularExpressions;

namespace SkorykShop.Api.Modules.Catalog;

/// <summary>Wspólne reguły tekstów w katalogu: slug, puste pola i długości.</summary>
internal static partial class CatalogText
{
    public static bool IsSlug(string value) => SlugPattern().IsMatch(value);

    public static string? EmptyToNull(string? value) =>
        string.IsNullOrWhiteSpace(value) ? null : value.Trim();

    public static void AddLengthError(Dictionary<string, string[]> errors, string field, string? value, int maxLength)
    {
        if (value?.Trim().Length > maxLength)
        {
            errors[field] = [$"Pole może mieć najwyżej {maxLength} znaków."];
        }
    }

    [GeneratedRegex("^[a-z0-9]+(?:-[a-z0-9]+)*$")]
    private static partial Regex SlugPattern();
}
