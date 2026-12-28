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
        // "Card" (Stripe), "Paymob" or "CashOnDelivery"
        [Required]
        public string PaymentMethod { get; set; } = default!;
        // Required for Paymob billing data.
        public string? PhoneNumber { get; set; }
    }
}
