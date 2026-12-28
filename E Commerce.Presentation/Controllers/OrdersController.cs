using E_Commerce.Services_Abstraction;
using E_Commerce.Shared.DTOs.OrderDTOs;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace E_Commerce.Presentation.Controllers
{
    [Authorize]
    public class OrdersController : ApiBaseController
    {
        private readonly IOrderService _orderService;

        public OrdersController(IOrderService orderService)
        {
            _orderService = orderService;
        }

        // POST : BaseUrl/api/Orders
        [HttpPost]
        public async Task<ActionResult<OrderDTO>> CreateOrder(CreateOrderDTO createOrderDTO)
        {
            var Email = User.FindFirst(ClaimTypes.Email)?.Value;
            var Result = await _orderService.CreateOrderAsync(Email!, createOrderDTO);
            if (Result.IsFailure)
                return BadRequest(Result.Errors);

            return Ok(Result.Value);
        }

        // GET : BaseUrl/api/Orders
        [HttpGet]
        public async Task<ActionResult<IEnumerable<OrderDTO>>> GetOrdersForUser()
        {
            var Email = User.FindFirst(ClaimTypes.Email)?.Value;
            var Orders = await _orderService.GetOrdersForUserAsync(Email!);
            return Ok(Orders);
        }

        // GET : BaseUrl/api/Orders/{id}
        [HttpGet("{id}")]
        public async Task<ActionResult<OrderDTO>> GetOrderById(int id)
        {
            var Email = User.FindFirst(ClaimTypes.Email)?.Value;
            var IsAdmin = User.IsInRole("Admin") || User.IsInRole("DemoAdmin");
            var Result = await _orderService.GetOrderByIdAsync(id, Email!, IsAdmin);
            if (Result.IsFailure)
                return NotFound(Result.Errors);

            return Ok(Result.Value);
        }

        // GET : BaseUrl/api/Orders/DeliveryMethods
        [AllowAnonymous]
        [HttpGet("DeliveryMethods")]
        public async Task<ActionResult<IEnumerable<DeliveryMethodDTO>>> GetDeliveryMethods()
        {
            var DeliveryMethods = await _orderService.GetDeliveryMethodsAsync();
            return Ok(DeliveryMethods);
        }
    }
}
