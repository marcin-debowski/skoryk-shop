using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace SkorykShop.Api.Modules.Catalog;

public class CategoryConfiguration : IEntityTypeConfiguration<Category>
{
    public void Configure(EntityTypeBuilder<Category> builder)
    {
        builder.Property(c => c.Name).HasMaxLength(100);
        builder.Property(c => c.Slug).HasMaxLength(120);
        builder.Property(c => c.Description).HasMaxLength(2000);
        builder.Property(c => c.SeoTitle).HasMaxLength(70);
        builder.Property(c => c.SeoDescription).HasMaxLength(160);

        builder.HasIndex(c => c.Slug).IsUnique();
    }
}
