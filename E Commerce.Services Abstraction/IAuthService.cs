using E_Commerce.Shared.CommonResult;
using E_Commerce.Shared.DTOs.AuthDTOs;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace E_Commerce.Services_Abstraction
{
    public interface IAuthService
    {
        Task<Result<UserDTO>> RegisterAsync(RegisterDTO registerDTO);
        Task<Result<UserDTO>> LoginAsync(LoginDTO loginDTO);
        Task<Result<UserDTO>> DemoLoginAsync();
        Task<Result<UserDTO>> GetCurrentUserAsync(string email);
    }
}
