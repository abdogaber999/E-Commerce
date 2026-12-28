using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace E_Commerce.Domain.Entities.ProductModule
{
    public class Product : BaseEntity<int>
    {
        public string Name { get; set; } = default!;
        public string Description { get; set; } = default!;
        public string PictureUrl { get; set; } = default!;
        public decimal Price { get; set; }

        // Stock lives on the variants; the product total shown in the
        // store is the sum of its variants.

        // Price before the current offer, when the product is discounted.
        public decimal? OldPrice { get; set; }

        #region Relationships
        public int BrandId { get; set; }
        public ProductBrand ProductBrand { get; set; } = default!;
        public int TypeId { get; set; }
        public ProductType ProductType { get; set; } = default!;
        public ICollection<ProductVariant> Variants { get; set; } = [];
        #endregion
    }
}
