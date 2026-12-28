using E_Commerce.Domain.Entities.OrderModule;

namespace E_Commerce.Services.Specifications
{
    internal class OrderSpecifications : BaseSpecifications<Order, int>
    {
        // Get Order By Id
        public OrderSpecifications(int orderId)
            : base(O => O.Id == orderId)
        {
            AddInclude(O => O.Items);
            AddInclude(O => O.DeliveryMethod);
        }

        // Get Orders For User
        public OrderSpecifications(string buyerEmail)
            : base(O => O.BuyerEmail == buyerEmail)
        {
            AddInclude(O => O.Items);
            AddInclude(O => O.DeliveryMethod);
            AddOrderByDescending(O => O.OrderDate);
        }

        // Get All Orders
        public OrderSpecifications()
            : base(O => true)
        {
            AddInclude(O => O.Items);
            AddInclude(O => O.DeliveryMethod);
            AddOrderByDescending(O => O.OrderDate);
        }
    }

    internal class OrderByPaymentIntentSpecification : BaseSpecifications<Order, int>
    {
        public OrderByPaymentIntentSpecification(string paymentIntentId)
            : base(O => O.PaymentIntentId == paymentIntentId)
        {
            AddInclude(O => O.Items);
            AddInclude(O => O.DeliveryMethod);
        }
    }
}
