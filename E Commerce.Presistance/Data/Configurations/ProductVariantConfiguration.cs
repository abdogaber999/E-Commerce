using E_Commerce.Domain.Entities.ProductModule;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace E_Commerce.Persistence.Data.Configurations
{
    public class ProductVariantConfiguration : IEntityTypeConfiguration<ProductVariant>
    {
        public void Configure(EntityTypeBuilder<ProductVariant> builder)
        {
            builder.Property(X => X.Size).HasMaxLength(20);
            builder.Property(X => X.Color).HasMaxLength(50);

            builder.HasOne(X => X.Product)
                   .WithMany(X => X.Variants)
                   .HasForeignKey(X => X.ProductId)
                   .OnDelete(DeleteBehavior.Cascade);
        }
    }
}
