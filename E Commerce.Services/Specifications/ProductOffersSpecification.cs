using E_Commerce.Domain.Entities.ProductModule;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace E_Commerce.Services.Specifications
{
    internal class ProductOffersSpecification : BaseSpecifications<Product, int>
    {
        // Products currently on offer, biggest discount first is applied
        // by the service after mapping.
        public ProductOffersSpecification()
            : base(P => P.OldPrice.HasValue && P.OldPrice.Value > P.Price)
        {
            AddInclude(P => P.ProductType);
            AddInclude(P => P.ProductBrand);
            AddInclude(P => P.Variants);
        }
    }
}
