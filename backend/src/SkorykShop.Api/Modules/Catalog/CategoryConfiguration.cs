using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace SkorykShop.Api.Modules.Catalog;

public class CategoryConfiguration : IEntityTypeConfiguration<Category>
{
    public void Configure(EntityTypeBuilder<Category> builder)
    {
        builder.Property(c => c.Name).HasMaxLength(Category.NameMaxLength);
        builder.Property(c => c.Slug).HasMaxLength(Category.SlugMaxLength);
        builder.Property(c => c.Description).HasMaxLength(Category.DescriptionMaxLength);
        builder.Property(c => c.SeoTitle).HasMaxLength(Category.SeoTitleMaxLength);
        builder.Property(c => c.SeoDescription).HasMaxLength(Category.SeoDescriptionMaxLength);
        builder.Property(c => c.ImageFileName).HasMaxLength(ProductImage.FileNameMaxLength);

        builder.HasIndex(c => c.Slug).IsUnique();
    }
}
