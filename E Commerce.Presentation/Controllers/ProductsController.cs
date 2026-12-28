using E_Commerce.Presentation.Attributes;
using E_Commerce.ServicesAbstraction;
using E_Commerce.Shared;
using E_Commerce.Shared.DTOs.ProductDTOs;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace E_Commerce.Presentation.Controllers
{
    public class ProductsController : ApiBaseController
    {
        private readonly IProductService _productService;

        public ProductsController(IProductService productService)
        {
            _productService = productService;
        }

        // GetAllProduct
        [HttpGet]
        [RedisCache]
        // GET : BaseUrl/api/Products
        public async Task<ActionResult<PaginatedResult<ProductDTO>>> GetAllProducts([FromQuery] ProductQueryParams queryParams)
        {
            var Products = await _productService.GetAllProductAsync(queryParams);
            return Ok(Products);
        }

        // GET : BaseUrl/api/Products/offers
        [HttpGet("offers")]
        [RedisCache]
        public async Task<ActionResult<IEnumerable<ProductDTO>>> GetOffers([FromQuery] int count = 8)
        {
            var Offers = await _productService.GetOffersAsync(count);
            return Ok(Offers);
        }

        // GetProduct
        [HttpGet("{id}")]
        // GET : BaseUrl/api/Products/1
        public async Task<ActionResult<ProductDTO>> GetProduct(int id)
        {
            var Result = await _productService.GetProductAsync(id);
            return Ok(Result);
        }

        // GET : BaseUrl/api/Products/types
        [HttpGet("types")]
        public async Task<ActionResult<IEnumerable<TypeDTO>>> GetAllTypes()
        {
            var Types = await _productService.GetAllTypesAsync();
            return Ok(Types);
        }

        [HttpGet("brands")]
        // GET : BaseUrl/api/Products/brands
        public async Task<ActionResult<IEnumerable<BrandDTO>>> GetAllBrands()
        {
            var Brands = await _productService.GetAllBrandsAsync();
            return Ok(Brands);
        }


    }
}
