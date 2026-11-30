using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace SkorykShop.Api.Modules.Catalog;

public class ProductConfiguration : IEntityTypeConfiguration<Product>
{
    public void Configure(EntityTypeBuilder<Product> builder)
    {
        builder.Property(p => p.Name).HasMaxLength(Product.NameMaxLength);
        builder.Property(p => p.Slug).HasMaxLength(Product.SlugMaxLength);
        builder.Property(p => p.Sku).HasMaxLength(Product.SkuMaxLength);
        builder.Property(p => p.ShortDescription).HasMaxLength(Product.ShortDescriptionMaxLength);
        builder.Property(p => p.Description).HasMaxLength(Product.DescriptionMaxLength);
        builder.Property(p => p.SeoTitle).HasMaxLength(Product.SeoTitleMaxLength);
        builder.Property(p => p.SeoDescription).HasMaxLength(Product.SeoDescriptionMaxLength);
        builder.Property(p => p.ManufacturerName).HasMaxLength(Product.ManufacturerNameMaxLength);
        builder.Property(p => p.ManufacturerAddress).HasMaxLength(Product.ManufacturerAddressMaxLength);
        builder.Property(p => p.ManufacturerContact).HasMaxLength(Product.ManufacturerContactMaxLength);
        builder.Property(p => p.ResponsiblePerson).HasMaxLength(Product.ResponsiblePersonMaxLength);
        builder.Property(p => p.SafetyInfo).HasMaxLength(Product.SafetyInfoMaxLength);

        builder.Property(p => p.PriceGross).HasPrecision(10, 2);
        builder.Property(p => p.Status).HasConversion<string>().HasMaxLength(20);

        builder.HasIndex(p => p.Slug).IsUnique();
        builder.HasIndex(p => p.Sku).IsUnique();
        builder.HasIndex(p => p.Status);

        builder.HasMany(p => p.Images)
            .WithOne()
            .HasForeignKey(i => i.ProductId)
            .OnDelete(DeleteBehavior.Cascade);

        // Tabela łącząca produkty z kategoriami. Usunięcie produktu usuwa jego powiązania,
        // a kategorii z produktami baza nie pozwoli usunąć (Restrict).
        builder.HasMany(p => p.Categories)
            .WithMany()
            .UsingEntity(
                "ProductCategories",
                category => category.HasOne(typeof(Category)).WithMany()
                    .HasForeignKey("CategoryId").OnDelete(DeleteBehavior.Restrict),
                product => product.HasOne(typeof(Product)).WithMany()
                    .HasForeignKey("ProductId").OnDelete(DeleteBehavior.Cascade),
                join => join.HasKey("ProductId", "CategoryId"));
    }
}
