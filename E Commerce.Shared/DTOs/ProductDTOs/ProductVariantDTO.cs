namespace E_Commerce.Shared.DTOs.ProductDTOs
{
    public class ProductVariantDTO
    {
        public int Id { get; set; }
        public string? Size { get; set; }
        public string? Color { get; set; }
        public int StockQuantity { get; set; }
    }
}
