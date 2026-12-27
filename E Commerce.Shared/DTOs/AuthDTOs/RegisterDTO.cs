using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace E_Commerce.Shared.DTOs.AuthDTOs
{
    public class RegisterDTO
    {
        [Required(ErrorMessage = "Display Name Is Required")]
        public string DisplayName { get; set; } = default!;

        [Required(ErrorMessage = "Email Is Required")]
        [EmailAddress(ErrorMessage = "Email Is Not Valid")]
        public string Email { get; set; } = default!;

        [Required(ErrorMessage = "Password Is Required")]
        public string Password { get; set; } = default!;
    }
}
