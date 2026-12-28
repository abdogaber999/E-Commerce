using AutoMapper;
using E_Commerce.Domain.Contracts;
using E_Commerce.Domain.Entities.OrderModule;
using E_Commerce.Domain.Entities.ProductModule;
using E_Commerce.Services.Specifications;
using E_Commerce.Services_Abstraction;
using E_Commerce.Shared.CommonResult;
using E_Commerce.Shared.DTOs.OrderDTOs;

namespace E_Commerce.Services
{
    public class OrderService : IOrderService
    {
        private readonly IUnitOfWork _unitOfWork;
        private readonly IBasketRepository _basketRepository;
        private readonly IPaymentService _paymentService;
        private readonly IPaymobService _paymobService;
        private readonly IMapper _mapper;

        public OrderService(IUnitOfWork unitOfWork, IBasketRepository basketRepository,
            IPaymentService paymentService, IPaymobService paymobService, IMapper mapper)
        {
            _unitOfWork = unitOfWork;
            _basketRepository = basketRepository;
            _paymentService = paymentService;
            _paymobService = paymobService;
            _mapper = mapper;
        }

        public async Task<Result<OrderDTO>> CreateOrderAsync(string buyerEmail, CreateOrderDTO createOrderDTO)
        {
            if (!Enum.TryParse<PaymentMethod>(createOrderDTO.PaymentMethod, true, out var PaymentMethod))
                return Error.Validation("Order.InvalidPaymentMethod",
                    "PaymentMethod must be Card, Paymob or CashOnDelivery");

            if (PaymentMethod == PaymentMethod.Paymob)
            {
                if (!_paymobService.IsConfigured)
                    return Error.Failure("Payment.NotConfigured",
                        "Paymob payments are not configured. Choose cash on delivery to complete your order.");
                if (string.IsNullOrWhiteSpace(createOrderDTO.PhoneNumber))
                    return Error.Validation("Order.PhoneNumberRequired",
                        "PhoneNumber is required for Paymob payments");
            }

            var Basket = await _basketRepository.GetBasketAsync(createOrderDTO.BasketId);
            if (Basket is null || Basket.Items.Count == 0)
                return Error.NotFound("Basket.NotFound",
                    $"Basket With Id {createOrderDTO.BasketId} Is NotFound Or Empty");

            var DeliveryMethod = await _unitOfWork.GetRepository<DeliveryMethod, int>()
                .GetByIdAsync(createOrderDTO.DeliveryMethodId);
            if (DeliveryMethod is null)
                return Error.NotFound("DeliveryMethod.NotFound",
                    $"Delivery Method With Id {createOrderDTO.DeliveryMethodId} Is NotFound");

            // Build the items from database prices, never from the client.
            var OrderItems = new List<OrderItem>();
            foreach (var Item in Basket.Items)
            {
                var Product = await _unitOfWork.GetRepository<Product, int>().GetByIdAsync(Item.Id);
                if (Product is null)
                    return Error.NotFound("Product.NotFound", $"Product With Id {Item.Id} Is NotFound");

                // The chosen size/color must belong to this product; the
                // snapshot keeps what the customer picked on the order.
                ProductVariant? Variant = null;
                if (Item.VariantId.HasValue)
                {
                    Variant = await _unitOfWork.GetRepository<ProductVariant, int>()
                        .GetByIdAsync(Item.VariantId.Value);
                    if (Variant is null || Variant.ProductId != Product.Id)
                        return Error.Validation("ProductVariant.Invalid",
                            $"The selected option of {Product.Name} is not available");
                }

                OrderItems.Add(new OrderItem
                {
                    ProductId = Product.Id,
                    ProductName = Product.Name,
                    PictureUrl = Product.PictureUrl,
                    Price = Product.Price,
                    Quantity = Item.Quantity,
                    VariantId = Variant?.Id,
                    Size = Variant?.Size,
                    Color = Variant?.Color
                });
            }

            var Subtotal = OrderItems.Sum(I => I.Price * I.Quantity);
            string? ClientSecret = null;

            // Fail fast on stock before creating a payment intent. An
            // existing order that already holds stock is checked again
            // below, after its old items are released.
            Order? ExistingOrder = null;
            if (!string.IsNullOrEmpty(Basket.PaymentIntentId))
            {
                var ExistingSpec = new OrderByPaymentIntentSpecification(Basket.PaymentIntentId);
                ExistingOrder = await _unitOfWork.GetRepository<Order, int>().GetByIdAsync(ExistingSpec);
            }

            if (ExistingOrder is null || !StockHelper.HoldsStock(ExistingOrder.Status))
            {
                foreach (var Group in OrderItems.Where(item => item.VariantId.HasValue)
                             .GroupBy(item => item.VariantId!.Value))
                {
                    var Variant = await _unitOfWork.GetRepository<ProductVariant, int>()
                        .GetByIdAsync(Group.Key);
                    var First = Group.First();
                    var Quantity = Group.Sum(item => item.Quantity);
                    if (Variant is not null && Quantity > Variant.StockQuantity)
                        return Error.Validation("Product.OutOfStock",
                            Variant.StockQuantity <= 0
                                ? $"{StockHelper.DescribeVariant(First.ProductName, First.Size, First.Color)} is sold out"
                                : $"Only {Variant.StockQuantity} left of {StockHelper.DescribeVariant(First.ProductName, First.Size, First.Color)}");
                }
            }

            if (PaymentMethod == PaymentMethod.Card)
            {
                var PaymentResult = await _paymentService
                    .CreateOrUpdatePaymentIntentAsync(Basket.Id, DeliveryMethod.Id);
                if (PaymentResult.IsFailure)
                    return Result<OrderDTO>.Fail(PaymentResult.Errors.ToList());

                ClientSecret = PaymentResult.Value.ClientSecret;
                Basket = await _basketRepository.GetBasketAsync(Basket.Id);
            }

            Order? Order = null;
            if (PaymentMethod == PaymentMethod.Card && !string.IsNullOrEmpty(Basket!.PaymentIntentId))
            {
                var Spec = new OrderByPaymentIntentSpecification(Basket.PaymentIntentId);
                Order = await _unitOfWork.GetRepository<Order, int>().GetByIdAsync(Spec);
            }

            if (Order is null)
            {
                var StockError = await StockHelper.ReserveAsync(_unitOfWork, OrderItems);
                if (StockError is not null)
                    return StockError;

                Order = new Order
                {
                    BuyerEmail = buyerEmail,
                    ShippingAddress = _mapper.Map<ShippingAddress>(createOrderDTO.ShippingAddress),
                    DeliveryMethodId = DeliveryMethod.Id,
                    DeliveryMethod = DeliveryMethod,
                    Items = OrderItems,
                    Subtotal = Subtotal,
                    PaymentMethod = PaymentMethod,
                    PaymentIntentId = PaymentMethod == PaymentMethod.Card
                        ? Basket.PaymentIntentId : null
                };
                await _unitOfWork.GetRepository<Order, int>().AddAsync(Order);
            }
            else
            {
                // Replacing the items of an order that already holds stock:
                // release the old items first, then reserve the new ones.
                // Nothing is saved yet, so returning on a stock error
                // leaves the database untouched.
                if (StockHelper.HoldsStock(Order.Status))
                    await StockHelper.ReleaseAsync(_unitOfWork, Order.Items);

                var StockError = await StockHelper.ReserveAsync(_unitOfWork, OrderItems);
                if (StockError is not null)
                    return StockError;

                Order.ShippingAddress = _mapper.Map<ShippingAddress>(createOrderDTO.ShippingAddress);
                Order.DeliveryMethodId = DeliveryMethod.Id;
                Order.DeliveryMethod = DeliveryMethod;
                Order.Items = OrderItems;
                Order.Subtotal = Subtotal;
                Order.PaymentMethod = PaymentMethod;
                if (Order.Status == OrderStatus.PaymentFailed)
                    Order.Status = OrderStatus.Pending;
                _unitOfWork.GetRepository<Order, int>().Update(Order);
            }

            // The card may already be confirmed before the order is created;
            // in that case the webhook had no order to update yet.
            if (PaymentMethod == PaymentMethod.Card && !string.IsNullOrEmpty(Order.PaymentIntentId)
                && await _paymentService.IsPaymentSucceededAsync(Order.PaymentIntentId))
            {
                Order.Status = OrderStatus.PaymentReceived;
            }

            await _unitOfWork.SaveChangesAsync();
            await _basketRepository.DeleteBasketAsync(Basket.Id);

            var OrderDTO = _mapper.Map<OrderDTO>(Order);
            OrderDTO.ClientSecret = ClientSecret;

            if (PaymentMethod == PaymentMethod.Paymob)
            {
                // The order is saved first so its id can be sent to Paymob
                // as the special reference. If creating the intention fails,
                // the pending order stays and payment can be retried from
                // the order details page.
                var CheckoutResult = await _paymobService.CreateCheckoutUrlAsync(
                    Order.Id, Order.GetTotal(), buyerEmail,
                    createOrderDTO.ShippingAddress, createOrderDTO.PhoneNumber!);
                if (CheckoutResult.IsFailure)
                    return Result<OrderDTO>.Fail(CheckoutResult.Errors.ToList());

                OrderDTO.PaymobCheckoutUrl = CheckoutResult.Value;
            }

            return OrderDTO;
        }

        public async Task<Result<OrderDTO>> CreatePaymobCheckoutAsync(int orderId,
            string buyerEmail, string phoneNumber)
        {
            var Spec = new OrderSpecifications(orderId);
            var Order = await _unitOfWork.GetRepository<Order, int>().GetByIdAsync(Spec);
            if (Order is null || Order.BuyerEmail != buyerEmail)
                return Error.NotFound("Order.NotFound", $"Order With Id {orderId} Is NotFound");

            if (Order.PaymentMethod != PaymentMethod.Paymob
                || Order.Status is not (OrderStatus.Pending or OrderStatus.PaymentFailed))
                return Error.Validation("Order.NotPayable",
                    "This order is not waiting for a Paymob payment");

            if (string.IsNullOrWhiteSpace(phoneNumber))
                return Error.Validation("Order.PhoneNumberRequired",
                    "PhoneNumber is required for Paymob payments");

            var CheckoutResult = await _paymobService.CreateCheckoutUrlAsync(
                Order.Id, Order.GetTotal(), buyerEmail,
                _mapper.Map<AddressDTO>(Order.ShippingAddress), phoneNumber);
            if (CheckoutResult.IsFailure)
                return Result<OrderDTO>.Fail(CheckoutResult.Errors.ToList());

            if (Order.Status == OrderStatus.PaymentFailed)
            {
                // Stock was released when the payment failed, so reserve
                // it again for the retry; if it no longer fits, the order
                // stays PaymentFailed and no checkout is handed out.
                var StockError = await StockHelper.ReserveAsync(_unitOfWork, Order.Items);
                if (StockError is not null)
                    return StockError;

                Order.Status = OrderStatus.Pending;
                _unitOfWork.GetRepository<Order, int>().Update(Order);
                await _unitOfWork.SaveChangesAsync();
            }

            var OrderDTO = _mapper.Map<OrderDTO>(Order);
            OrderDTO.PaymobCheckoutUrl = CheckoutResult.Value;
            return OrderDTO;
        }

        public async Task<IEnumerable<OrderDTO>> GetOrdersForUserAsync(string buyerEmail)
        {
            var Spec = new OrderSpecifications(buyerEmail);
            var Orders = await _unitOfWork.GetRepository<Order, int>().GetAllAsync(Spec);
            return _mapper.Map<IEnumerable<OrderDTO>>(Orders);
        }

        public async Task<Result<OrderDTO>> GetOrderByIdAsync(int orderId, string buyerEmail, bool isAdmin)
        {
            var Spec = new OrderSpecifications(orderId);
            var Order = await _unitOfWork.GetRepository<Order, int>().GetByIdAsync(Spec);
            if (Order is null || (!isAdmin && Order.BuyerEmail != buyerEmail))
                return Error.NotFound("Order.NotFound", $"Order With Id {orderId} Is NotFound");

            return _mapper.Map<OrderDTO>(Order);
        }

        public async Task<IEnumerable<DeliveryMethodDTO>> GetDeliveryMethodsAsync()
        {
            var DeliveryMethods = await _unitOfWork.GetRepository<DeliveryMethod, int>().GetAllAsync();
            return _mapper.Map<IEnumerable<DeliveryMethodDTO>>(DeliveryMethods);
        }

        public async Task<IEnumerable<OrderDTO>> GetAllOrdersAsync()
        {
            var Spec = new OrderSpecifications();
            var Orders = await _unitOfWork.GetRepository<Order, int>().GetAllAsync(Spec);
            return _mapper.Map<IEnumerable<OrderDTO>>(Orders);
        }

        public async Task<Result<OrderDTO>> UpdateOrderStatusAsync(int orderId, string status)
        {
            if (!Enum.TryParse<OrderStatus>(status, true, out var NewStatus))
                return Error.Validation("Order.InvalidStatus", $"Status {status} Is Not Valid");

            var Spec = new OrderSpecifications(orderId);
            var Order = await _unitOfWork.GetRepository<Order, int>().GetByIdAsync(Spec);
            if (Order is null)
                return Error.NotFound("Order.NotFound", $"Order With Id {orderId} Is NotFound");

            if (!IsValidTransition(Order.Status, NewStatus))
                return Error.Validation("Order.InvalidTransition",
                    $"Order can not move from {Order.Status} to {NewStatus}");

            // Cancelling or failing payment releases the reserved stock;
            // moving a failed order back to Pending reserves it again.
            if (StockHelper.HoldsStock(Order.Status) && !StockHelper.HoldsStock(NewStatus))
            {
                await StockHelper.ReleaseAsync(_unitOfWork, Order.Items);
            }
            else if (!StockHelper.HoldsStock(Order.Status) && StockHelper.HoldsStock(NewStatus))
            {
                var StockError = await StockHelper.ReserveAsync(_unitOfWork, Order.Items);
                if (StockError is not null)
                    return StockError;
            }

            Order.Status = NewStatus;
            _unitOfWork.GetRepository<Order, int>().Update(Order);
            await _unitOfWork.SaveChangesAsync();
            return _mapper.Map<OrderDTO>(Order);
        }

        private static bool IsValidTransition(OrderStatus current, OrderStatus next)
        {
            if (current == next)
                return true;

            return current switch
            {
                OrderStatus.Pending => next is OrderStatus.PaymentReceived or OrderStatus.PaymentFailed
                    or OrderStatus.Shipped or OrderStatus.Cancelled,
                OrderStatus.PaymentReceived => next is OrderStatus.Shipped or OrderStatus.Cancelled,
                OrderStatus.PaymentFailed => next is OrderStatus.Pending or OrderStatus.Cancelled,
                OrderStatus.Shipped => next is OrderStatus.Delivered,
                _ => false
            };
        }
    }
}
