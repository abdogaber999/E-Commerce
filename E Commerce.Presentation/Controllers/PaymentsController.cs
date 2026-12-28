using E_Commerce.Services_Abstraction;
using E_Commerce.Shared.DTOs.BasketDTOs;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace E_Commerce.Presentation.Controllers
{
    public class PaymentsController : ApiBaseController
    {
        private readonly IPaymentService _paymentService;

        public PaymentsController(IPaymentService paymentService)
        {
            _paymentService = paymentService;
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
    }
}
