using E_Commerce.Services_Abstraction;
using E_Commerce.Shared.DTOs.OrderDTOs;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace E_Commerce.Presentation.Controllers
{
    [ApiController]
    [Route("api/Admin/Orders")]
    [Authorize(Roles = "Admin,DemoAdmin")]
    public class AdminOrdersController : ControllerBase
    {
        private readonly IOrderService _orderService;

        public AdminOrdersController(IOrderService orderService)
        {
            _orderService = orderService;
        }

        // GET : BaseUrl/api/Admin/Orders
        [HttpGet]
        public async Task<ActionResult<IEnumerable<OrderDTO>>> GetAllOrders()
        {
            var Orders = await _orderService.GetAllOrdersAsync();
            return Ok(Orders);
        }

        // PATCH : BaseUrl/api/Admin/Orders/{id}/Status
        [Authorize(Roles = "Admin")]
        [HttpPatch("{id}/Status")]
        public async Task<ActionResult<OrderDTO>> UpdateOrderStatus(int id, UpdateOrderStatusDTO updateOrderStatusDTO)
        {
            var Result = await _orderService.UpdateOrderStatusAsync(id, updateOrderStatusDTO.Status);
            if (Result.IsFailure)
                return BadRequest(Result.Errors);

            return Ok(Result.Value);
        }
    }
}
