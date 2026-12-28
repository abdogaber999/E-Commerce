using E_Commerce.Domain.Contracts;
using E_Commerce.Domain.Entities.OrderModule;
using E_Commerce.Domain.Entities.ProductModule;
using E_Commerce.Shared.CommonResult;

namespace E_Commerce.Services
{
    // Stock is reserved when an order is created and held while the order is
    // Pending, PaymentReceived, Shipped or Delivered. It is released when the
    // order is Cancelled or its payment fails, and reserved again if a
    // failed payment is retried.
    internal static class StockHelper
    {
        public static bool HoldsStock(OrderStatus status)
            => status is OrderStatus.Pending or OrderStatus.PaymentReceived
                or OrderStatus.Shipped or OrderStatus.Delivered;

        // Checks every item first, then decrements, so a failed check never
        // leaves some products decremented and others not.
        public static async Task<Error?> ReserveAsync(IUnitOfWork unitOfWork,
            IEnumerable<OrderItem> items, bool allowOversell = false)
        {
            var Products = new List<(Product Product, int Quantity)>();
            foreach (var Item in items)
            {
                var Product = await unitOfWork.GetRepository<Product, int>()
                    .GetByIdAsync(Item.ProductId);
                if (Product is null)
                    return Error.NotFound("Product.NotFound",
                        $"Product With Id {Item.ProductId} Is NotFound");

                if (!allowOversell && Item.Quantity > Product.StockQuantity)
                    return Error.Validation("Product.OutOfStock",
                        Product.StockQuantity <= 0
                            ? $"{Product.Name} is out of stock"
                            : $"Only {Product.StockQuantity} left of {Product.Name}");

                Products.Add((Product, Item.Quantity));
            }

            foreach (var (Product, Quantity) in Products)
            {
                Product.StockQuantity -= Quantity;
                unitOfWork.GetRepository<Product, int>().Update(Product);
            }

            return null;
        }

        public static async Task ReleaseAsync(IUnitOfWork unitOfWork,
            IEnumerable<OrderItem> items)
        {
            foreach (var Item in items)
            {
                var Product = await unitOfWork.GetRepository<Product, int>()
                    .GetByIdAsync(Item.ProductId);
                if (Product is null)
                    continue;

                Product.StockQuantity += Item.Quantity;
                unitOfWork.GetRepository<Product, int>().Update(Product);
            }
        }
    }
}
