namespace E_Commerce.Domain.Entities.OrderModule
{
    public class Order : BaseEntity<int>
    {
        public string BuyerEmail { get; set; } = default!;
        public DateTimeOffset OrderDate { get; set; } = DateTimeOffset.UtcNow;
        public OrderStatus Status { get; set; } = OrderStatus.Pending;
        public PaymentMethod PaymentMethod { get; set; }
        public string? PaymentIntentId { get; set; }
        public decimal Subtotal { get; set; }

        public ShippingAddress ShippingAddress { get; set; } = default!;

        public int DeliveryMethodId { get; set; }
        public DeliveryMethod DeliveryMethod { get; set; } = default!;

        public ICollection<OrderItem> Items { get; set; } = [];

        public decimal GetTotal() => Subtotal + DeliveryMethod.Cost;
    }
}
