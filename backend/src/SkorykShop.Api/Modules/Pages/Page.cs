namespace SkorykShop.Api.Modules.Pages;

/// <summary>Strona informacyjna sklepu, np. regulamin. Treść w formacie Markdown.</summary>
public class Page
{
    public const int SlugMaxLength = 60;
    public const int TitleMaxLength = 120;

    public Guid Id { get; set; }
    public required string Slug { get; set; }
    public required string Title { get; set; }
    public required string Content { get; set; }
    public int SortOrder { get; set; }
    public DateTimeOffset UpdatedAt { get; set; }
}
