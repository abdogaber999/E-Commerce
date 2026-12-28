namespace E_Commerce.Domain.Entities.ProductModule
{
    // One purchasable option of a product, for example size M in black.
    // Stock lives on the variant: a size or color can sell out while the
    // product as a whole is still available. Size or Color is null when
    // the product does not have that option (a bag has colors but no
    // sizes, a watch may have a single variant with neither).
    public class ProductVariant : BaseEntity<int>
    {
        public int ProductId { get; set; }
        public Product Product { get; set; } = default!;
        public string? Size { get; set; }
        public string? Color { get; set; }
        public int StockQuantity { get; set; }
    }
}
