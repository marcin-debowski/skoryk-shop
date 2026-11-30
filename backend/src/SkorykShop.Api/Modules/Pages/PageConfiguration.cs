using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace SkorykShop.Api.Modules.Pages;

public class PageConfiguration : IEntityTypeConfiguration<Page>
{
    public void Configure(EntityTypeBuilder<Page> builder)
    {
        builder.Property(p => p.Slug).HasMaxLength(Page.SlugMaxLength);
        builder.Property(p => p.Title).HasMaxLength(Page.TitleMaxLength);
        builder.HasIndex(p => p.Slug).IsUnique();
    }
}
