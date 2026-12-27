using E_Commerce.Services_Abstraction;
using E_Commerce.Shared.CommonResult;
using E_Commerce.Shared.DTOs.AuthDTOs;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Security.Claims;
using System.Text;
using System.Threading.Tasks;

namespace E_Commerce.Presentation.Controllers
{
    public class AccountController : ApiBaseController
    {
        private readonly IAuthService _authService;

        public AccountController(IAuthService authService)
        {
            _authService = authService;
        }

        // POST : BaseUrl/api/Account/Register
        [HttpPost("Register")]
        public async Task<ActionResult<UserDTO>> Register(RegisterDTO registerDTO)
        {
            var Result = await _authService.RegisterAsync(registerDTO);
            if (Result.IsFailure)
                return BadRequest(Result.Errors);

            return Ok(Result.Value);
        }

        // POST : BaseUrl/api/Account/Login
        [HttpPost("Login")]
        public async Task<ActionResult<UserDTO>> Login(LoginDTO loginDTO)
        {
            var Result = await _authService.LoginAsync(loginDTO);
            if (Result.IsFailure)
                return Unauthorized(Result.Errors);

            return Ok(Result.Value);
        }

        // POST : BaseUrl/api/Account/DemoLogin
        [HttpPost("DemoLogin")]
        public async Task<ActionResult<UserDTO>> DemoLogin()
        {
            var Result = await _authService.DemoLoginAsync();
            if (Result.IsFailure)
            {
                if (Result.Errors.Any(error => error.Type == ErrorType.NotFound))
                    return NotFound(Result.Errors);

                return BadRequest(Result.Errors);
            }

            return Ok(Result.Value);
        }

        // GET : BaseUrl/api/Account
        [Authorize]
        [HttpGet]
        public async Task<ActionResult<UserDTO>> GetCurrentUser()
        {
            var Email = User.FindFirst(ClaimTypes.Email)?.Value;
            var Result = await _authService.GetCurrentUserAsync(Email!);
            if (Result.IsFailure)
                return NotFound(Result.Errors);

            return Ok(Result.Value);
        }
    }
}
