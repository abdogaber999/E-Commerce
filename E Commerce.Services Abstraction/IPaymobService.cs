using E_Commerce.Shared.CommonResult;
using E_Commerce.Shared.DTOs.OrderDTOs;

namespace E_Commerce.Services_Abstraction
{
    public interface IPaymobService
    {
        bool IsConfigured { get; }

        // Creates a Paymob payment intention for a saved order and returns
        // the Unified Checkout URL the customer is redirected to.
        Task<Result<string>> CreateCheckoutUrlAsync(int orderId, decimal total,
            string buyerEmail, AddressDTO shippingAddress, string phoneNumber);

        // Handles the server-to-server transaction processed callback.
        Task<Result> HandleCallbackAsync(string json, string hmac);
    }
}
