namespace SkorykShop.Api.Modules.Catalog;

public class Category
{
    public const int NameMaxLength = 100;
    public const int SlugMaxLength = 120;
    public const int DescriptionMaxLength = 2000;
    public const int SeoTitleMaxLength = 70;
    public const int SeoDescriptionMaxLength = 160;

    public Guid Id { get; set; }
    public required string Name { get; set; }
    public required string Slug { get; set; }
    public string? Description { get; set; }
    public string? SeoTitle { get; set; }
    public string? SeoDescription { get; set; }
    public string? ImageFileName { get; set; }
    public bool IsVisible { get; set; } = true;
    public int SortOrder { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
    public DateTimeOffset UpdatedAt { get; set; }
}
