using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace E_Commerce.Shared.DTOs.ProductDTOs
{
    public class ProductDTO
    {
        public int Id { get; set; }
        public string Name { get; set; } = default!;
        public string Description { get; set; } = default!;
        public string PictureUrl { get; set; } = default!;
        public decimal Price { get; set; }
        public decimal? OldPrice { get; set; }
        public int DiscountPercentage { get; set; }
        public string ProductType { get; set; } = default!;
        public string ProductBrand { get; set; } = default!;
        // Total across all variants, for cards and the low-stock badge.
        public int StockQuantity { get; set; }
        public ICollection<ProductVariantDTO> Variants { get; set; } = [];
    }
}
