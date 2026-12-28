using E_Commerce.Services_Abstraction;
using Microsoft.Extensions.Configuration;
using Microsoft.IdentityModel.Tokens;
using System;
using System.Collections.Generic;
using System.IdentityModel.Tokens.Jwt;
using System.Linq;
using System.Security.Claims;
using System.Text;
using System.Threading.Tasks;

namespace E_Commerce.Services
{
    public class TokenService : ITokenService
    {
        private readonly IConfiguration _configuration;

        public TokenService(IConfiguration configuration)
        {
            _configuration = configuration;
        }

        public string CreateToken(string email, string displayName, IList<string> roles)
        {
            var Claims = new List<Claim>
            {
                new Claim(ClaimTypes.Email, email),
                new Claim(ClaimTypes.Name, displayName)
            };

            foreach (var Role in roles)
                Claims.Add(new Claim(ClaimTypes.Role, Role));

            var Key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_configuration["JwtSettings:Key"]!));
            var SigningCredentials = new SigningCredentials(Key, SecurityAlgorithms.HmacSha256);

            var Token = new JwtSecurityToken(
                issuer: _configuration["JwtSettings:Issuer"],
                audience: _configuration["JwtSettings:Audience"],
                claims: Claims,
                expires: DateTime.UtcNow.AddDays(double.Parse(_configuration["JwtSettings:DurationInDays"]!)),
                signingCredentials: SigningCredentials);

            return new JwtSecurityTokenHandler().WriteToken(Token);
        }
    }
}
