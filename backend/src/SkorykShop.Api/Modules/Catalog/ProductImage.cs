namespace SkorykShop.Api.Modules.Catalog;

/// <summary>Zdjęcie produktu. Pierwsze w kolejności (<see cref="SortOrder"/> = 0) jest zdjęciem głównym.</summary>
public class ProductImage
{
    public const int FileNameMaxLength = 100;

    public Guid Id { get; set; }
    public Guid ProductId { get; set; }
    public required string FileName { get; set; }
    public int SortOrder { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
}
