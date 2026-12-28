using E_Commerce.Domain.Contracts;
using E_Commerce.Domain.Entities.OrderModule;
using E_Commerce.Services.Specifications;
using E_Commerce.Services_Abstraction;
using E_Commerce.Shared.CommonResult;
using E_Commerce.Shared.DTOs.OrderDTOs;
using Microsoft.Extensions.Configuration;
using System.Net.Http.Headers;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;

namespace E_Commerce.Services
{
    // Paymob (Egypt) card payments through the Intention API and the hosted
    // Unified Checkout page. Test and live mode share the same base URL;
    // the mode is decided by the keys and integration id that are configured.
    public class PaymobService : IPaymobService
    {
        private readonly HttpClient _httpClient;
        private readonly IUnitOfWork _unitOfWork;
        private readonly IConfiguration _configuration;

        public PaymobService(HttpClient httpClient, IUnitOfWork unitOfWork,
            IConfiguration configuration)
        {
            _httpClient = httpClient;
            _unitOfWork = unitOfWork;
            _configuration = configuration;
        }

        private string? SecretKey => _configuration["PaymobSettings:SecretKey"];
        private string? PublicKey => _configuration["PaymobSettings:PublicKey"];
        private string? HmacSecret => _configuration["PaymobSettings:HmacSecret"];
        private int CardIntegrationId =>
            int.TryParse(_configuration["PaymobSettings:CardIntegrationId"], out var Id) ? Id : 0;
        private string BaseUrl =>
            (_configuration["PaymobSettings:BaseUrl"] ?? "https://accept.paymob.com").TrimEnd('/');

        public bool IsConfigured =>
            !string.IsNullOrWhiteSpace(SecretKey)
            && !string.IsNullOrWhiteSpace(PublicKey)
            && CardIntegrationId > 0;

        public async Task<Result<string>> CreateCheckoutUrlAsync(int orderId, decimal total,
            string buyerEmail, AddressDTO shippingAddress, string phoneNumber)
        {
            if (!IsConfigured)
                return Error.Failure("Payment.NotConfigured",
                    "Paymob payments are not configured. Set PaymobSettings:SecretKey, " +
                    "PaymobSettings:PublicKey and PaymobSettings:CardIntegrationId to test-mode values.");

            var AmountCents = (long)Math.Round(total * 100);
            var NotificationUrl = _configuration["PaymobSettings:NotificationUrl"];
            var RedirectionUrl = _configuration["PaymobSettings:RedirectionUrl"];
            if (string.IsNullOrWhiteSpace(RedirectionUrl))
            {
                var ClientUrl = (_configuration["PaymobSettings:ClientUrl"]
                    ?? "http://localhost:4200").TrimEnd('/');
                RedirectionUrl = $"{ClientUrl}/checkout/payment-result";
            }

            var Payload = new Dictionary<string, object?>
            {
                ["amount"] = AmountCents,
                ["currency"] = "EGP",
                ["payment_methods"] = new[] { CardIntegrationId },
                ["items"] = new[]
                {
                    new Dictionary<string, object?>
                    {
                        ["name"] = $"Order #{orderId}",
                        ["amount"] = AmountCents,
                        ["description"] = "E-Commerce order",
                        ["quantity"] = 1
                    }
                },
                ["billing_data"] = new Dictionary<string, object?>
                {
                    ["first_name"] = shippingAddress.FirstName,
                    ["last_name"] = shippingAddress.LastName,
                    ["phone_number"] = phoneNumber,
                    ["email"] = buyerEmail,
                    ["street"] = shippingAddress.Street,
                    ["building"] = "NA",
                    ["floor"] = "NA",
                    ["apartment"] = "NA",
                    ["city"] = shippingAddress.City,
                    ["country"] = "EGY",
                    ["state"] = shippingAddress.City
                },
                ["special_reference"] = orderId.ToString(),
                ["redirection_url"] = RedirectionUrl
            };
            if (!string.IsNullOrWhiteSpace(NotificationUrl))
                Payload["notification_url"] = NotificationUrl;

            using var Request = new HttpRequestMessage(HttpMethod.Post, $"{BaseUrl}/v1/intention/");
            Request.Headers.Authorization = new AuthenticationHeaderValue("Token", SecretKey);
            Request.Content = new StringContent(
                JsonSerializer.Serialize(Payload), Encoding.UTF8, "application/json");

            HttpResponseMessage Response;
            try
            {
                Response = await _httpClient.SendAsync(Request);
            }
            catch (HttpRequestException ex)
            {
                return Error.Failure("Payment.PaymobError", ex.Message);
            }

            var Body = await Response.Content.ReadAsStringAsync();
            if (!Response.IsSuccessStatusCode)
                return Error.Failure("Payment.PaymobError",
                    $"Paymob rejected the payment intention ({(int)Response.StatusCode}): {Body}");

            using var Document = JsonDocument.Parse(Body);
            if (!Document.RootElement.TryGetProperty("client_secret", out var ClientSecret)
                || string.IsNullOrEmpty(ClientSecret.GetString()))
                return Error.Failure("Payment.PaymobError",
                    "Paymob did not return a client secret for the payment intention.");

            return $"{BaseUrl}/unifiedcheckout/?publicKey={Uri.EscapeDataString(PublicKey!)}" +
                   $"&clientSecret={Uri.EscapeDataString(ClientSecret.GetString()!)}";
        }

        public async Task<Result> HandleCallbackAsync(string json, string hmac)
        {
            if (string.IsNullOrWhiteSpace(HmacSecret))
                return Result.Fail(Error.Failure("Payment.NotConfigured",
                    "Paymob HMAC secret is not configured."));

            JsonDocument Document;
            try
            {
                Document = JsonDocument.Parse(json);
            }
            catch (JsonException ex)
            {
                return Result.Fail(Error.Validation("Payment.InvalidCallback", ex.Message));
            }

            using (Document)
            {
                var Root = Document.RootElement;
                // Card token callbacks and other types need no order update.
                if (!Root.TryGetProperty("type", out var Type)
                    || Type.GetString() != "TRANSACTION"
                    || !Root.TryGetProperty("obj", out var Transaction))
                    return Result.Ok();

                if (!IsValidHmac(Transaction, hmac))
                    return Result.Fail(Error.Validation("Payment.InvalidCallback",
                        "Paymob callback HMAC verification failed."));

                var MerchantOrderId = GetNestedString(Transaction, "order", "merchant_order_id");
                if (!int.TryParse(MerchantOrderId, out var OrderId))
                    return Result.Ok();

                var Spec = new OrderSpecifications(OrderId);
                var Order = await _unitOfWork.GetRepository<Order, int>().GetByIdAsync(Spec);
                if (Order is null || Order.PaymentMethod != PaymentMethod.Paymob)
                    return Result.Ok();

                // A valid HMAC proves Paymob sent the callback; the amount
                // still has to match what the order was created for.
                var AmountCents = GetLong(Transaction, "amount_cents");
                var Currency = GetString(Transaction, "currency");
                if (AmountCents != (long)Math.Round(Order.GetTotal() * 100) || Currency != "EGP")
                    return Result.Fail(Error.Validation("Payment.AmountMismatch",
                        "Paymob callback amount does not match the order total."));

                var Success = GetBool(Transaction, "success");
                var Pending = GetBool(Transaction, "pending");

                // Idempotent: repeated callbacks keep the same final state,
                // and a paid order is never moved back by a later failure.
                if (Success && !Pending)
                {
                    if (Order.Status == OrderStatus.PaymentFailed)
                    {
                        // Stock was released when the payment failed; the
                        // order is paid now, so reserve it again even if
                        // it oversells.
                        await StockHelper.ReserveAsync(_unitOfWork, Order.Items, allowOversell: true);
                        Order.Status = OrderStatus.PaymentReceived;
                    }
                    else if (Order.Status == OrderStatus.Pending)
                    {
                        Order.Status = OrderStatus.PaymentReceived;
                    }
                }
                else if (!Success && !Pending)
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

                Order.PaymentIntentId = $"paymob:{GetLong(Transaction, "id")}";
                _unitOfWork.GetRepository<Order, int>().Update(Order);
                await _unitOfWork.SaveChangesAsync();
                return Result.Ok();
            }
        }

        // Paymob signs a fixed, ordered list of transaction fields with
        // HMAC-SHA512 and sends the digest as the hmac query parameter.
        private bool IsValidHmac(JsonElement transaction, string hmac)
        {
            if (string.IsNullOrEmpty(hmac))
                return false;

            var Signed = string.Concat(
                GetRaw(transaction, "amount_cents"),
                GetRaw(transaction, "created_at"),
                GetRaw(transaction, "currency"),
                GetRaw(transaction, "error_occured"),
                GetRaw(transaction, "has_parent_transaction"),
                GetRaw(transaction, "id"),
                GetRaw(transaction, "integration_id"),
                GetRaw(transaction, "is_3d_secure"),
                GetRaw(transaction, "is_auth"),
                GetRaw(transaction, "is_capture"),
                GetRaw(transaction, "is_refunded"),
                GetRaw(transaction, "is_standalone_payment"),
                GetRaw(transaction, "is_voided"),
                GetNestedRaw(transaction, "order", "id"),
                GetRaw(transaction, "owner"),
                GetRaw(transaction, "pending"),
                GetNestedRaw(transaction, "source_data", "pan"),
                GetNestedRaw(transaction, "source_data", "sub_type"),
                GetNestedRaw(transaction, "source_data", "type"),
                GetRaw(transaction, "success"));

            using var Hmac = new HMACSHA512(Encoding.UTF8.GetBytes(HmacSecret!));
            var Digest = Convert.ToHexString(
                Hmac.ComputeHash(Encoding.UTF8.GetBytes(Signed))).ToLowerInvariant();

            return CryptographicOperations.FixedTimeEquals(
                Encoding.UTF8.GetBytes(Digest),
                Encoding.UTF8.GetBytes(hmac.ToLowerInvariant()));
        }

        private static string GetRaw(JsonElement element, string property)
        {
            if (!element.TryGetProperty(property, out var Value))
                return string.Empty;

            return Value.ValueKind switch
            {
                JsonValueKind.String => Value.GetString() ?? string.Empty,
                JsonValueKind.True => "true",
                JsonValueKind.False => "false",
                JsonValueKind.Null => string.Empty,
                _ => Value.GetRawText()
            };
        }

        private static string GetNestedRaw(JsonElement element, string property, string nested)
            => element.TryGetProperty(property, out var Value)
                ? GetRaw(Value, nested)
                : string.Empty;

        private static string? GetString(JsonElement element, string property)
            => element.TryGetProperty(property, out var Value)
                && Value.ValueKind == JsonValueKind.String
                ? Value.GetString()
                : null;

        private static string? GetNestedString(JsonElement element, string property, string nested)
            => element.TryGetProperty(property, out var Value)
                ? GetString(Value, nested)
                : null;

        private static long GetLong(JsonElement element, string property)
            => element.TryGetProperty(property, out var Value)
                && Value.ValueKind == JsonValueKind.Number
                && Value.TryGetInt64(out var Number)
                ? Number
                : 0;

        private static bool GetBool(JsonElement element, string property)
            => element.TryGetProperty(property, out var Value)
                && Value.ValueKind == JsonValueKind.True;
    }
}
