using E_Commerce.Domain.Contracts;
using E_Commerce.Domain.Entities;
using E_Commerce.Domain.Entities.Identity;
using E_Commerce.Domain.Entities.ProductModule;
using E_Commerce.Persistence.Data.DbContexts;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Text.Json;
using System.Threading.Tasks;

namespace E_Commerce.Persistence.Data.DataSeed
{
    public class DataInitializer : IDataInitializer
    {
        private readonly StoreDbContext _dbContext;
        private readonly RoleManager<IdentityRole> _roleManager;
        private readonly UserManager<AppUser> _userManager;
        private readonly IConfiguration _configuration;

        public DataInitializer(StoreDbContext dbContext, RoleManager<IdentityRole> roleManager,
            UserManager<AppUser> userManager, IConfiguration configuration)
        {
            _dbContext = dbContext;
            _roleManager = roleManager;
            _userManager = userManager;
            _configuration = configuration;
        }
        public async Task InitializeAsync()
        {
            try
            {
                await SeedRolesAndAdminAsync();
                await SeedDemoUsersAsync();

                var HasProducts = await _dbContext.Products.AnyAsync();
                var HasBrands = await _dbContext.ProductBrands.AnyAsync();
                var HasTypes = await _dbContext.ProductTypes.AnyAsync();
                if (HasProducts && HasBrands && HasTypes) return;

                if(!HasBrands)
                   await SeedDataFromJsonAsync<ProductBrand ,int>("brands.json" , _dbContext.ProductBrands);
                if(!HasTypes)
                   await SeedDataFromJsonAsync<ProductType ,int>("types.json" , _dbContext.ProductTypes); 
                await _dbContext.SaveChangesAsync();

                if(!HasProducts)
                   await SeedDataFromJsonAsync<Product ,int>("products.json" , _dbContext.Products);
                await _dbContext.SaveChangesAsync();
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Data Seeding Filed : {ex}"); 
            }
        }

        private async Task SeedRolesAndAdminAsync()
        {
            foreach (var Role in new[] { "Customer", "Admin", "DemoAdmin" })
            {
                if (!await _roleManager.RoleExistsAsync(Role))
                    await _roleManager.CreateAsync(new IdentityRole(Role));
            }

            var AdminEmail = _configuration["AdminUser:Email"];
            var AdminPassword = _configuration["AdminUser:Password"];
            if (string.IsNullOrWhiteSpace(AdminEmail) || string.IsNullOrWhiteSpace(AdminPassword))
                return;

            var Admin = await _userManager.FindByEmailAsync(AdminEmail);
            if (Admin is not null)
                return;

            Admin = new AppUser
            {
                DisplayName = _configuration["AdminUser:DisplayName"] ?? "Admin",
                Email = AdminEmail,
                UserName = AdminEmail
            };

            var Result = await _userManager.CreateAsync(Admin, AdminPassword);
            if (Result.Succeeded)
                await _userManager.AddToRoleAsync(Admin, "Admin");
        }

        private async Task SeedDemoUsersAsync()
        {
            if (!bool.TryParse(_configuration["DemoMode:Enabled"], out var DemoModeEnabled) || !DemoModeEnabled)
                return;

            await SeedDemoAccountAsync("demo@ecommerce.local", "Demo Customer", "Demo@12345", "Customer");
            await SeedDemoAccountAsync("admin@ecommerce.local", "Demo Admin", "Admin@12345", "DemoAdmin");
        }

        private async Task SeedDemoAccountAsync(string Email, string DisplayName, string Password, string Role)
        {
            var DemoUser = await _userManager.FindByEmailAsync(Email);
            if (DemoUser is null)
            {
                DemoUser = new AppUser
                {
                    DisplayName = DisplayName,
                    Email = Email,
                    UserName = Email
                };

                var Result = await _userManager.CreateAsync(DemoUser, Password);
                if (!Result.Succeeded)
                    return;
            }

            if (!await _userManager.IsInRoleAsync(DemoUser, Role))
                await _userManager.AddToRoleAsync(DemoUser, Role);
        }

        private async Task SeedDataFromJsonAsync<T ,TKey>(string fileName , DbSet<T> dbset) where T : BaseEntity<TKey>
        {

            var FilePath = @"..\E Commerce.Presistance\Data\DataSeed\JsonFiles\" + fileName;
            if (!File.Exists(FilePath)) throw new FileNotFoundException($"File {fileName} Is Not Exists");

            try
            {
                using var dataStream = File.OpenRead(FilePath);

                var data = await JsonSerializer.DeserializeAsync<List<T>>(dataStream ,new JsonSerializerOptions()
                { 
                    PropertyNameCaseInsensitive = true
                });
                if (data is not null)
                {
                  await dbset.AddRangeAsync(data);
                }

            }
            catch(Exception ex)
            {
                Console.WriteLine($"Error While Reading JSON Folw {ex}");
                return;
            }

        }
    }
}
