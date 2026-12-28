using System.ComponentModel.DataAnnotations;

namespace E_Commerce.Shared.DTOs.OrderDTOs
{
    public class CreateOrderDTO
    {
        [Required]
        public string BasketId { get; set; } = default!;
        [Range(1, int.MaxValue)]
        public int DeliveryMethodId { get; set; }
        [Required]
        public AddressDTO ShippingAddress { get; set; } = default!;
        // "Card" or "CashOnDelivery"
        [Required]
        public string PaymentMethod { get; set; } = default!;
    }
}
