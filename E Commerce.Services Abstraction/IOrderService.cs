using E_Commerce.Shared.CommonResult;
using E_Commerce.Shared.DTOs.OrderDTOs;

namespace E_Commerce.Services_Abstraction
{
    public interface IOrderService
    {
        Task<Result<OrderDTO>> CreateOrderAsync(string buyerEmail, CreateOrderDTO createOrderDTO);
        Task<Result<OrderDTO>> CreatePaymobCheckoutAsync(int orderId, string buyerEmail, string phoneNumber);
        Task<IEnumerable<OrderDTO>> GetOrdersForUserAsync(string buyerEmail);
        Task<Result<OrderDTO>> GetOrderByIdAsync(int orderId, string buyerEmail, bool isAdmin);
        Task<IEnumerable<DeliveryMethodDTO>> GetDeliveryMethodsAsync();
        Task<IEnumerable<OrderDTO>> GetAllOrdersAsync();
        Task<Result<OrderDTO>> UpdateOrderStatusAsync(int orderId, string status);
    }
}
