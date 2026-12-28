using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace E_Commerce.Services_Abstraction
{
    public interface ITokenService
    {
        string CreateToken(string email, string displayName, IList<string> roles);
    }
}
