using E_Commerce.Services_Abstraction;
using E_Commerce.Shared.DTOs.BasketDTOs;
using E_Commerce.Shared.DTOs.OrderDTOs;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Configuration;
using System.Security.Claims;

namespace E_Commerce.Presentation.Controllers
{
    public class PaymentsController : ApiBaseController
    {
        private readonly IPaymentService _paymentService;
        private readonly IPaymobService _paymobService;
        private readonly IOrderService _orderService;
        private readonly IConfiguration _configuration;

        public PaymentsController(IPaymentService paymentService, IPaymobService paymobService,
            IOrderService orderService, IConfiguration configuration)
        {
            _paymentService = paymentService;
            _paymobService = paymobService;
            _orderService = orderService;
            _configuration = configuration;
        }

        // POST : BaseUrl/api/Payments/{basketId}?deliveryMethodId=
        [Authorize]
        [HttpPost("{basketId}")]
        public async Task<ActionResult<BasketDTO>> CreateOrUpdatePaymentIntent(string basketId, int? deliveryMethodId)
        {
            var Result = await _paymentService.CreateOrUpdatePaymentIntentAsync(basketId, deliveryMethodId);
            if (Result.IsFailure)
                return BadRequest(Result.Errors);

            return Ok(Result.Value);
        }

        // POST : BaseUrl/api/Payments/webhook
        [HttpPost("webhook")]
        public async Task<ActionResult> StripeWebhook()
        {
            var Json = await new StreamReader(Request.Body).ReadToEndAsync();
            var Signature = Request.Headers["Stripe-Signature"].ToString();
            var Result = await _paymentService.HandleWebhookAsync(Json, Signature);
            if (Result.IsFailure)
                return BadRequest(Result.Errors);

            return Ok();
        }

        // POST : BaseUrl/api/Payments/paymob/{orderId}
        // Creates a fresh Paymob checkout for a pending Paymob order,
        // for example when the customer closed the payment page.
        [Authorize]
        [HttpPost("paymob/{orderId}")]
        public async Task<ActionResult<OrderDTO>> CreatePaymobCheckout(int orderId,
            PaymobCheckoutDTO paymobCheckoutDTO)
        {
            var Email = User.FindFirst(ClaimTypes.Email)?.Value;
            var Result = await _orderService.CreatePaymobCheckoutAsync(
                orderId, Email!, paymobCheckoutDTO.PhoneNumber);
            if (Result.IsFailure)
                return BadRequest(Result.Errors);

            return Ok(Result.Value);
        }

        // POST : BaseUrl/api/Payments/paymob/callback?hmac=
        // Paymob transaction processed callback (server to server).
        // This is the source of truth for the order payment status.
        [HttpPost("paymob/callback")]
        public async Task<ActionResult> PaymobCallback([FromQuery] string hmac)
        {
            var Json = await new StreamReader(Request.Body).ReadToEndAsync();
            var Result = await _paymobService.HandleCallbackAsync(Json, hmac);
            if (Result.IsFailure)
                return BadRequest(Result.Errors);

            return Ok();
        }

        // GET : BaseUrl/api/Payments/paymob/callback
        // Optional browser response callback: sends the customer to the
        // Angular payment result page. The order status itself is only
        // updated by the POST callback above.
        [HttpGet("paymob/callback")]
        public ActionResult PaymobResponseCallback()
        {
            var ClientUrl = (_configuration["PaymobSettings:ClientUrl"]
                ?? "http://localhost:4200").TrimEnd('/');
            var Query = Request.QueryString.Value ?? string.Empty;
            return Redirect($"{ClientUrl}/checkout/payment-result{Query}");
        }
    }
}
