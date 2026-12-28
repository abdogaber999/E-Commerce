namespace E_Commerce.Domain.Entities.OrderModule
{
    public class OrderItem : BaseEntity<int>
    {
        public int ProductId { get; set; }
        public string ProductName { get; set; } = default!;
        public string PictureUrl { get; set; } = default!;
        public decimal Price { get; set; }
        public int Quantity { get; set; }
        public int? VariantId { get; set; }
        public string? Size { get; set; }
        public string? Color { get; set; }

        public int OrderId { get; set; }
    }
}
