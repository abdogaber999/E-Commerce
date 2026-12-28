using E_Commerce.Domain.Entities.OrderModule;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace E_Commerce.Persistence.Data.Configurations
{
    public class OrderConfiguration : IEntityTypeConfiguration<Order>
    {
        public void Configure(EntityTypeBuilder<Order> builder)
        {
            builder.Property(X => X.BuyerEmail)
                   .HasMaxLength(256);

            builder.Property(X => X.Status)
                   .HasConversion<string>()
                   .HasMaxLength(50);

            builder.Property(X => X.PaymentMethod)
                   .HasConversion<string>()
                   .HasMaxLength(50);

            builder.Property(X => X.Subtotal)
                   .HasPrecision(18, 2);

            builder.OwnsOne(X => X.ShippingAddress, address =>
            {
                address.Property(A => A.FirstName).HasMaxLength(50);
                address.Property(A => A.LastName).HasMaxLength(50);
                address.Property(A => A.Street).HasMaxLength(200);
                address.Property(A => A.City).HasMaxLength(100);
                address.Property(A => A.Country).HasMaxLength(100);
            });

            builder.HasOne(X => X.DeliveryMethod)
                   .WithMany()
                   .HasForeignKey(X => X.DeliveryMethodId)
                   .OnDelete(DeleteBehavior.Restrict);

            builder.HasMany(X => X.Items)
                   .WithOne()
                   .HasForeignKey(I => I.OrderId)
                   .OnDelete(DeleteBehavior.Cascade);
        }
    }

    public class OrderItemConfiguration : IEntityTypeConfiguration<OrderItem>
    {
        public void Configure(EntityTypeBuilder<OrderItem> builder)
        {
            builder.Property(X => X.ProductName)
                   .HasMaxLength(100);

            builder.Property(X => X.PictureUrl)
                   .HasMaxLength(500);

            builder.Property(X => X.Price)
                   .HasPrecision(18, 2);
        }
    }
}
