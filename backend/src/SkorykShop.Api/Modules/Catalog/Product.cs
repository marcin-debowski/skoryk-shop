using System.Text.Json.Serialization;

namespace SkorykShop.Api.Modules.Catalog;

[JsonConverter(typeof(JsonStringEnumConverter<ProductStatus>))]
public enum ProductStatus
{
    Draft,
    Active,
    Archived,
}

public class Product
{
    public const int NameMaxLength = 200;
    public const int SlugMaxLength = 220;
    public const int SkuMaxLength = 64;
    public const int ShortDescriptionMaxLength = 500;
    public const int DescriptionMaxLength = 20000;
    public const int SeoTitleMaxLength = 70;
    public const int SeoDescriptionMaxLength = 160;
    public const int ManufacturerNameMaxLength = 200;
    public const int ManufacturerAddressMaxLength = 500;
    public const int ManufacturerContactMaxLength = 200;
    public const int ResponsiblePersonMaxLength = 500;
    public const int SafetyInfoMaxLength = 5000;

    /// <summary>Poniżej tej liczby sztuk stan jest niski.</summary>
    public const int LowStockThreshold = 10;

    public Guid Id { get; set; }
    public required string Name { get; set; }
    public required string Slug { get; set; }
    public required string Sku { get; set; }
    public string? ShortDescription { get; set; }
    public string? Description { get; set; }

    /// <summary>Cena brutto w złotych.</summary>
    public decimal PriceGross { get; set; }

    /// <summary>Stawka VAT w procentach: 23, 8, 5 albo 0.</summary>
    public int VatRate { get; set; } = 23;

    public int Stock { get; set; }

    public int? WeightGrams { get; set; }
    public int? LengthMm { get; set; }
    public int? WidthMm { get; set; }
    public int? HeightMm { get; set; }

    // Dane wymagane przez GPSR (rozporządzenie UE 2023/988).
    public string? ManufacturerName { get; set; }
    public string? ManufacturerAddress { get; set; }
    public string? ManufacturerContact { get; set; }
    public string? ResponsiblePerson { get; set; }
    public string? SafetyInfo { get; set; }

    public string? SeoTitle { get; set; }
    public string? SeoDescription { get; set; }

    public ProductStatus Status { get; set; } = ProductStatus.Draft;

    /// <summary>Pokazuj w sekcji „Nowości” i z plakietką „Nowość”.</summary>
    public bool IsNew { get; set; }

    public DateTimeOffset CreatedAt { get; set; }
    public DateTimeOffset UpdatedAt { get; set; }

    public List<Category> Categories { get; set; } = [];
    public List<ProductImage> Images { get; set; } = [];
}
