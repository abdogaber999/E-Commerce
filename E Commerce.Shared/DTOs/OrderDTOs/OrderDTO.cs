namespace E_Commerce.Shared.DTOs.OrderDTOs
{
    public class OrderDTO
    {
        public int Id { get; set; }
        public string BuyerEmail { get; set; } = default!;
        public DateTimeOffset OrderDate { get; set; }
        public string Status { get; set; } = default!;
        public string PaymentMethod { get; set; } = default!;
        public decimal Subtotal { get; set; }
        public decimal DeliveryCost { get; set; }
        public decimal Total { get; set; }
        public string? ClientSecret { get; set; }
        public string? PaymobCheckoutUrl { get; set; }
        public AddressDTO ShippingAddress { get; set; } = default!;
        public string DeliveryMethod { get; set; } = default!;
        public ICollection<OrderItemDTO> Items { get; set; } = [];
    }
}
