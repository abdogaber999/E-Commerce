using AutoMapper;
using E_Commerce.Domain.Entities.ProductModule;
using E_Commerce.Shared.DTOs.ProductDTOs;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace E_Commerce.Services.MappingProfiles
{
    public class ProductProfile : Profile
    {
        public ProductProfile() 
        {
            CreateMap<ProductBrand, BrandDTO>();
            CreateMap<ProductVariant, ProductVariantDTO>();
            CreateMap<Product, ProductDTO>()
                .ForMember(dest => dest.ProductType, opt => opt.MapFrom(src => src.ProductType.Name))
                .ForMember(dest => dest.ProductBrand, opt => opt.MapFrom(src => src.ProductBrand.Name))
                .ForMember(dest => dest.PictureUrl, opt => opt.MapFrom<ProductPictureUrlResolver>())
                .ForMember(dest => dest.StockQuantity,
                    opt => opt.MapFrom(src => src.Variants.Sum(variant => variant.StockQuantity)))
                .ForMember(dest => dest.DiscountPercentage, opt => opt.MapFrom(src =>
                    src.OldPrice.HasValue && src.OldPrice.Value > src.Price
                        ? (int)Math.Round((src.OldPrice.Value - src.Price) / src.OldPrice.Value * 100)
                        : 0));
            CreateMap<ProductType, TypeDTO>().ReverseMap();
        }
        
    }
}
