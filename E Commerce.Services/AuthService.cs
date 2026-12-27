using E_Commerce.Domain.Entities.Identity;
using E_Commerce.Services_Abstraction;
using E_Commerce.Shared.CommonResult;
using E_Commerce.Shared.DTOs.AuthDTOs;
using Microsoft.AspNetCore.Identity;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace E_Commerce.Services
{
    public class AuthService : IAuthService
    {
        private readonly UserManager<AppUser> _userManager;
        private readonly ITokenService _tokenService;

        public AuthService(UserManager<AppUser> userManager, ITokenService tokenService)
        {
            _userManager = userManager;
            _tokenService = tokenService;
        }

        public async Task<Result<UserDTO>> RegisterAsync(RegisterDTO registerDTO)
        {
            var ExistingUser = await _userManager.FindByEmailAsync(registerDTO.Email);
            if (ExistingUser is not null)
                return Error.Validation("Email.AlreadyExists", "Email Is Already Registered");

            var User = new AppUser
            {
                DisplayName = registerDTO.DisplayName,
                Email = registerDTO.Email,
                UserName = registerDTO.Email
            };

            var Result = await _userManager.CreateAsync(User, registerDTO.Password);
            if (!Result.Succeeded)
            {
                var Errors = Result.Errors
                    .Select(error => Error.Validation(error.Code, error.Description))
                    .ToList();
                return Errors;
            }

            await _userManager.AddToRoleAsync(User, "Customer");

            return await CreateUserDTOAsync(User);
        }

        public async Task<Result<UserDTO>> LoginAsync(LoginDTO loginDTO)
        {
            var User = await _userManager.FindByEmailAsync(loginDTO.Email);
            if (User is null || !await _userManager.CheckPasswordAsync(User, loginDTO.Password))
                return Error.InvalidCredentials("Login.InvalidCredentials", "Email Or Password Is Not Correct");

            return await CreateUserDTOAsync(User);
        }

        public async Task<Result<UserDTO>> GetCurrentUserAsync(string email)
        {
            var User = await _userManager.FindByEmailAsync(email);
            if (User is null)
                return Error.NotFound("User.NotFound", "User Was Not Found");

            return await CreateUserDTOAsync(User);
        }

        private async Task<UserDTO> CreateUserDTOAsync(AppUser user)
        {
            var Roles = await _userManager.GetRolesAsync(user);

            return new UserDTO
            {
                DisplayName = user.DisplayName,
                Email = user.Email!,
                Token = _tokenService.CreateToken(user.Email!, user.DisplayName, Roles)
            };
        }
    }
}
