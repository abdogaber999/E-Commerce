using E_Commerce.Domain.Contracts;
using E_Commerce.Domain.Entities;
using E_Commerce.Domain.Entities.Identity;
using E_Commerce.Domain.Entities.OrderModule;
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
                await SeedCatalogAsync();
                await SeedDeliveryMethodsAsync();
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

        private async Task SeedDeliveryMethodsAsync()
        {
            var DeliveryMethods = new List<DeliveryMethod>
            {
                new DeliveryMethod
                {
                    ShortName = "Standard",
                    Description = "Standard delivery within Cairo and Giza",
                    DeliveryTime = "2-4 Days",
                    Cost = 50
                },
                new DeliveryMethod
                {
                    ShortName = "Express",
                    Description = "Express delivery within Cairo and Giza",
                    DeliveryTime = "1 Day",
                    Cost = 100
                },
                new DeliveryMethod
                {
                    ShortName = "Other Governorates",
                    Description = "Delivery outside Cairo and Giza",
                    DeliveryTime = "3-5 Days",
                    Cost = 80
                }
            };

            var ExistingNames = await _dbContext.DeliveryMethods
                .Select(method => method.ShortName).ToListAsync();

            foreach (var Method in DeliveryMethods)
            {
                if (!ExistingNames.Contains(Method.ShortName, StringComparer.OrdinalIgnoreCase))
                    await _dbContext.DeliveryMethods.AddAsync(Method);
            }

            await _dbContext.SaveChangesAsync();
        }

        private async Task SeedCatalogAsync()
        {
            var Brands = await ReadSeedDataAsync<ProductBrand>("brands.json");
            var Types = await ReadSeedDataAsync<ProductType>("types.json");

            // BrandId and TypeId in products.json refer to the order of the
            // entries in brands.json and types.json, so keep the actual
            // database ids in the same order.
            var BrandIds = await EnsureSeedDataAsync(Brands, _dbContext.ProductBrands, brand => brand.Name);
            var TypeIds = await EnsureSeedDataAsync(Types, _dbContext.ProductTypes, type => type.Name);

            var Products = await ReadSeedDataAsync<Product>("products.json");
            var ExistingProducts = await _dbContext.Products.ToListAsync();

            foreach (var Product in Products)
            {
                var Existing = ExistingProducts.FirstOrDefault(product =>
                    string.Equals(product.Name, Product.Name, StringComparison.OrdinalIgnoreCase));

                if (Existing is not null)
                {
                    // Products that existed before inventory was added carry
                    // the -1 default; fill their stock once from the seed.
                    // A real stock value (including 0, sold out) is never
                    // overwritten, so restarts do not undo order decrements.
                    if (Existing.StockQuantity < 0)
                        Existing.StockQuantity = Product.StockQuantity;

                    // Pick up seeded offers on databases created before OldPrice
                    // existed, without overwriting a price set later.
                    if (Existing.OldPrice is null && Product.OldPrice.HasValue)
                        Existing.OldPrice = Product.OldPrice;
                    continue;
                }

                Product.BrandId = BrandIds[Product.BrandId - 1];
                Product.TypeId = TypeIds[Product.TypeId - 1];
                await _dbContext.Products.AddAsync(Product);
            }

            await _dbContext.SaveChangesAsync();
        }

        private async Task<List<int>> EnsureSeedDataAsync<T>(List<T> seedData, DbSet<T> dbset, Func<T, string> getName)
            where T : BaseEntity<int>
        {
            var Existing = await dbset.ToListAsync();
            var Ids = new List<int>();

            foreach (var Item in seedData)
            {
                var Match = Existing.FirstOrDefault(existing =>
                    string.Equals(getName(existing), getName(Item), StringComparison.OrdinalIgnoreCase));

                if (Match is null)
                {
                    await dbset.AddAsync(Item);
                    Match = Item;
                }

                Ids.Add(Match.Id);
            }

            await _dbContext.SaveChangesAsync();

            // Newly added rows only get their ids after saving.
            for (int i = 0; i < seedData.Count; i++)
            {
                if (Ids[i] == 0)
                    Ids[i] = seedData[i].Id;
            }

            return Ids;
        }

        private async Task<List<T>> ReadSeedDataAsync<T>(string fileName)
        {
            // Published builds carry the seed files next to the app; when
            // running from Visual Studio they are read from the project.
            var Candidates = new[]
            {
                Path.Combine(AppContext.BaseDirectory, "DataSeed", "JsonFiles", fileName),
                Path.Combine(Directory.GetCurrentDirectory(), "DataSeed", "JsonFiles", fileName),
                Path.Combine("..", "E Commerce.Presistance", "Data", "DataSeed", "JsonFiles", fileName)
            };
            var FilePath = Candidates.FirstOrDefault(File.Exists);
            if (FilePath is null) throw new FileNotFoundException($"File {fileName} Is Not Exists");

            using var dataStream = File.OpenRead(FilePath);

            var data = await JsonSerializer.DeserializeAsync<List<T>>(dataStream, new JsonSerializerOptions()
            {
                PropertyNameCaseInsensitive = true
            });

            return data ?? new List<T>();
        }
    }
}
