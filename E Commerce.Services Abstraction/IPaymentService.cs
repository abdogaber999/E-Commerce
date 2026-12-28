using E_Commerce.Shared.CommonResult;
using E_Commerce.Shared.DTOs.BasketDTOs;

namespace E_Commerce.Services_Abstraction
{
    public interface IPaymentService
    {
        Task<Result<BasketDTO>> CreateOrUpdatePaymentIntentAsync(string basketId, int? deliveryMethodId);
        Task<bool> IsPaymentSucceededAsync(string paymentIntentId);
        Task<Result> HandleWebhookAsync(string json, string signature);
    }
}
