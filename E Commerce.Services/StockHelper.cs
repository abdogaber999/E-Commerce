using E_Commerce.Domain.Contracts;
using E_Commerce.Domain.Entities.OrderModule;
using E_Commerce.Domain.Entities.ProductModule;
using E_Commerce.Shared.CommonResult;

namespace E_Commerce.Services
{
    // Stock is reserved per variant when an order is created and held while
    // the order is Pending, PaymentReceived, Shipped or Delivered. It is
    // released when the order is Cancelled or its payment fails, and
    // reserved again if a failed payment is retried. The product total
    // shown on cards is always the sum of its variants.
    internal static class StockHelper
    {
        public static bool HoldsStock(OrderStatus status)
            => status is OrderStatus.Pending or OrderStatus.PaymentReceived
                or OrderStatus.Shipped or OrderStatus.Delivered;

        public static string DescribeVariant(string productName, string? size, string? color)
        {
            var Options = new[] { size, color }.Where(option => !string.IsNullOrWhiteSpace(option));
            var Suffix = string.Join(", ", Options);
            return string.IsNullOrEmpty(Suffix) ? productName : $"{productName} ({Suffix})";
        }

        // Checks every item first, then decrements, so a failed check never
        // leaves some variants decremented and others not. Items for the
        // same variant are combined before checking.
        public static async Task<Error?> ReserveAsync(IUnitOfWork unitOfWork,
            IEnumerable<OrderItem> items, bool allowOversell = false)
        {
            var Variants = new List<(ProductVariant Variant, int Quantity)>();
            foreach (var Group in items.GroupBy(item => item.VariantId))
            {
                if (Group.Key is null)
                    continue;

                var Variant = await unitOfWork.GetRepository<ProductVariant, int>()
                    .GetByIdAsync(Group.Key.Value);
                var First = Group.First();
                if (Variant is null)
                    return Error.NotFound("ProductVariant.NotFound",
                        $"The selected option of {First.ProductName} is no longer available");

                var Quantity = Group.Sum(item => item.Quantity);
                if (!allowOversell && Quantity > Variant.StockQuantity)
                    return Error.Validation("Product.OutOfStock",
                        Variant.StockQuantity <= 0
                            ? $"{DescribeVariant(First.ProductName, First.Size, First.Color)} is sold out"
                            : $"Only {Variant.StockQuantity} left of {DescribeVariant(First.ProductName, First.Size, First.Color)}");

                Variants.Add((Variant, Quantity));
            }

            foreach (var (Variant, Quantity) in Variants)
            {
                Variant.StockQuantity -= Quantity;
                unitOfWork.GetRepository<ProductVariant, int>().Update(Variant);
            }

            return null;
        }

        public static async Task ReleaseAsync(IUnitOfWork unitOfWork,
            IEnumerable<OrderItem> items)
        {
            foreach (var Group in items.GroupBy(item => item.VariantId))
            {
                if (Group.Key is null)
                    continue;

                var Variant = await unitOfWork.GetRepository<ProductVariant, int>()
                    .GetByIdAsync(Group.Key.Value);
                if (Variant is null)
                    continue;

                Variant.StockQuantity += Group.Sum(item => item.Quantity);
                unitOfWork.GetRepository<ProductVariant, int>().Update(Variant);
            }
        }
    }
}
