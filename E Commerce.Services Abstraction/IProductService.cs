using E_Commerce.Shared;
using E_Commerce.Shared.CommonResult;
using E_Commerce.Shared.DTOs.ProductDTOs;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace E_Commerce.ServicesAbstraction
{
    public interface IProductService
    {
        // Get All Products
        Task<PaginatedResult<ProductDTO>> GetAllProductAsync(ProductQueryParams queryParams);

        // Get Product By Id
        Task<Result<ProductDTO>> GetProductAsync(int id);

        // Get Products On Offer
        Task<IEnumerable<ProductDTO>> GetOffersAsync(int count = 8);

        // Get All Brands
        Task<IEnumerable<BrandDTO>> GetAllBrandsAsync();

        // Get All Types
        Task<IEnumerable<TypeDTO>> GetAllTypesAsync();
    }
}
