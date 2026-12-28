using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace E_Commerce.Domain.Entities.BasketModule
{
    public class BasketItem
    {
        public int Id { get; set; }
        public string ProductName { get; set; } = default!;
        public string PictureUrl { get; set; } = default!;
        public decimal Price { get; set; }
        public int Quantity { get; set; }
        // Chosen variant, with size/color kept as a snapshot for display.
        public int? VariantId { get; set; }
        public string? Size { get; set; }
        public string? Color { get; set; }
    }
}
