using E_Commerce.Domain.Entities.ProductModule;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace E_Commerce.Persistence.Data.Configurations
{
    public class ProductConfiguration : IEntityTypeConfiguration<Product>
    {
        public void Configure(EntityTypeBuilder<Product> builder)
        {
            builder.Property(X => X.Name)
                   .HasMaxLength(100);

            builder.Property(X => X.Description)
                   .HasMaxLength(500);

            builder.Property(X => X.PictureUrl)
                   .HasMaxLength(200);

            builder.Property(X => X.Price)
                   .HasPrecision(18, 2);

            // Existing rows get -1 ("stock not set yet") when the column is
            // added, so the seeder can fill them once without ever refilling
            // a product that genuinely sold out.
            builder.Property(X => X.StockQuantity)
                   .HasDefaultValue(-1);

            builder.Property(X => X.OldPrice)
                   .HasPrecision(18, 2);

            builder.HasOne(X => X.ProductBrand)
                   .WithMany()
                   .HasForeignKey(X => X.BrandId);

            builder.HasOne(X => X.ProductType)
                   .WithMany()
                   .HasForeignKey(X => X.TypeId);



        }
    }
}
