using System.ComponentModel.DataAnnotations;

namespace E_Commerce.Shared.DTOs.OrderDTOs
{
    public class UpdateOrderStatusDTO
    {
        // Pending, PaymentReceived, PaymentFailed, Shipped, Delivered or Cancelled
        [Required]
        public string Status { get; set; } = default!;
    }
}
