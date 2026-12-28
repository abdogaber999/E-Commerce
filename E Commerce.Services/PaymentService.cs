using AutoMapper;
using E_Commerce.Domain.Contracts;
using E_Commerce.Domain.Entities.OrderModule;
using E_Commerce.Domain.Entities.ProductModule;
using E_Commerce.Services.Specifications;
using E_Commerce.Services_Abstraction;
using E_Commerce.Shared.CommonResult;
using E_Commerce.Shared.DTOs.BasketDTOs;
using Microsoft.Extensions.Configuration;
using Stripe;
using Product = E_Commerce.Domain.Entities.ProductModule.Product;

namespace E_Commerce.Services
{
    public class PaymentService : IPaymentService
    {
        private readonly IBasketRepository _basketRepository;
        private readonly IUnitOfWork _unitOfWork;
        private readonly IMapper _mapper;
        private readonly IConfiguration _configuration;

        public PaymentService(IBasketRepository basketRepository, IUnitOfWork unitOfWork,
            IMapper mapper, IConfiguration configuration)
        {
            _basketRepository = basketRepository;
            _unitOfWork = unitOfWork;
            _mapper = mapper;
            _configuration = configuration;
        }

        public async Task<Result<BasketDTO>> CreateOrUpdatePaymentIntentAsync(string basketId, int? deliveryMethodId)
        {
            var SecretKey = _configuration["StripeSettings:SecretKey"];
            if (string.IsNullOrWhiteSpace(SecretKey))
                return Error.Failure("Payment.NotConfigured",
                    "Card payments are not configured. Set StripeSettings:SecretKey to a Stripe test key.");

            var Basket = await _basketRepository.GetBasketAsync(basketId);
            if (Basket is null || Basket.Items.Count == 0)
                return Error.NotFound("Basket.NotFound", $"Basket With Id {basketId} Is NotFound Or Empty");

            if (deliveryMethodId.HasValue)
                Basket.DeliveryMethodId = deliveryMethodId.Value;

            decimal DeliveryCost = 0;
            if (Basket.DeliveryMethodId.HasValue)
            {
                var DeliveryMethod = await _unitOfWork.GetRepository<DeliveryMethod, int>()
                    .GetByIdAsync(Basket.DeliveryMethodId.Value);
                if (DeliveryMethod is null)
                    return Error.NotFound("DeliveryMethod.NotFound",
                        $"Delivery Method With Id {Basket.DeliveryMethodId.Value} Is NotFound");
                DeliveryCost = DeliveryMethod.Cost;
            }

            // Prices always come from the database, never from the client.
            decimal Subtotal = 0;
            foreach (var Item in Basket.Items)
            {
                var Product = await _unitOfWork.GetRepository<Product, int>().GetByIdAsync(Item.Id);
                if (Product is null)
                    return Error.NotFound("Product.NotFound", $"Product With Id {Item.Id} Is NotFound");
                Subtotal += Product.Price * Item.Quantity;
            }

            var Amount = (long)Math.Round((Subtotal + DeliveryCost) * 100);
            var Client = new StripeClient(SecretKey);

            try
            {
                PaymentIntent Intent;
                if (string.IsNullOrEmpty(Basket.PaymentIntentId))
                {
                    Intent = await Client.V1.PaymentIntents.CreateAsync(new PaymentIntentCreateOptions
                    {
                        Amount = Amount,
                        Currency = "egp",
                        AllowedPaymentMethodTypes = new List<string> { "card" }
                    });
                }
                else
                {
                    Intent = await Client.V1.PaymentIntents.GetAsync(Basket.PaymentIntentId); if (Intent.Status == "succeeded") { } else if (Intent.Status == "canceled") { Intent = await Client.V1.PaymentIntents.CreateAsync(new PaymentIntentCreateOptions { Amount = Amount, Currency = "egp", AllowedPaymentMethodTypes = new List<string> { "card" } }); } else Intent = await Client.V1.PaymentIntents.UpdateAsync(Basket.PaymentIntentId,
                        new PaymentIntentUpdateOptions { Amount = Amount });
                }

                Basket.PaymentIntentId = Intent.Id;
                Basket.ClientSecret = Intent.ClientSecret;
            }
            catch (StripeException ex)
            {
                return Error.Failure("Payment.StripeError", ex.StripeError?.Message ?? ex.Message);
            }

            var UpdatedBasket = await _basketRepository.CreateOrUpdateBasketAsync(Basket);
            return _mapper.Map<BasketDTO>(UpdatedBasket!);
        }

        public async Task<bool> IsPaymentSucceededAsync(string paymentIntentId)
        {
            var SecretKey = _configuration["StripeSettings:SecretKey"];
            if (string.IsNullOrWhiteSpace(SecretKey) || string.IsNullOrEmpty(paymentIntentId))
                return false;

            try
            {
                var Client = new StripeClient(SecretKey);
                var Intent = await Client.V1.PaymentIntents.GetAsync(paymentIntentId);
                return Intent.Status == "succeeded";
            }
            catch (StripeException)
            {
                return false;
            }
        }

        public async Task<Result> HandleWebhookAsync(string json, string signature)
        {
            var WebhookSecret = _configuration["StripeSettings:WebhookSecret"];
            if (string.IsNullOrWhiteSpace(WebhookSecret))
                return Result.Fail(Error.Failure("Payment.NotConfigured",
                    "Stripe webhook secret is not configured."));

            Event StripeEvent;
            try
            {
                StripeEvent = EventUtility.ConstructEvent(json, signature, WebhookSecret);
            }
            catch (StripeException ex)
            {
                return Result.Fail(Error.Validation("Payment.InvalidWebhook", ex.Message));
            }

            if (StripeEvent.Data.Object is not PaymentIntent Intent)
                return Result.Ok();

            var Spec = new OrderByPaymentIntentSpecification(Intent.Id);
            var Order = await _unitOfWork.GetRepository<Order, int>().GetByIdAsync(Spec);
            if (Order is null)
                return Result.Ok();

            if (StripeEvent.Type == "payment_intent.succeeded")
            {
                if (Order.Status == OrderStatus.PaymentFailed)
                {
                    // Stock was released when the payment failed; the order
                    // is paid now, so reserve it again even if it oversells.
                    await StockHelper.ReserveAsync(_unitOfWork, Order.Items, allowOversell: true);
                    Order.Status = OrderStatus.PaymentReceived;
                }
                else if (Order.Status == OrderStatus.Pending)
                {
                    Order.Status = OrderStatus.PaymentReceived;
                }
            }
            else if (StripeEvent.Type == "payment_intent.payment_failed")
            {
                if (Order.Status == OrderStatus.Pending)
                {
                    await StockHelper.ReleaseAsync(_unitOfWork, Order.Items);
                    Order.Status = OrderStatus.PaymentFailed;
                }
            }
            else
            {
                return Result.Ok();
            }

            _unitOfWork.GetRepository<Order, int>().Update(Order);
            await _unitOfWork.SaveChangesAsync();
            return Result.Ok();
        }
    }
}

