using System.ComponentModel.DataAnnotations;

namespace E_Commerce.Shared.DTOs.OrderDTOs
{
    public class PaymobCheckoutDTO
    {
        [Required]
        public string PhoneNumber { get; set; } = default!;
    }
}
