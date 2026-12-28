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
                await SeedVariantsAsync();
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
            var ExistingNames = await _dbContext.Products.Select(product => product.Name).ToListAsync();

            foreach (var Product in Products)
            {
                if (ExistingNames.Contains(Product.Name, StringComparer.OrdinalIgnoreCase))
                    continue;

                Product.BrandId = BrandIds[Product.BrandId - 1];
                Product.TypeId = TypeIds[Product.TypeId - 1];
                await _dbContext.Products.AddAsync(Product);
            }

            await _dbContext.SaveChangesAsync();
        }

        // Every product gets purchasable options with their own stock:
        // clothing has sizes and colors, footwear has shoe sizes and
        // colors, accessories have colors only (or a single variant).
        // Generation is deterministic from the product name, so fresh and
        // existing databases end up with the same options, including a
        // few sold-out and low-stock combinations. Products that already
        // have variants are left alone, so restarts never reset stock.
        private async Task SeedVariantsAsync()
        {
            var Products = await _dbContext.Products
                .Include(product => product.ProductType)
                .Include(product => product.Variants)
                .ToListAsync();

            foreach (var Product in Products.Where(product => product.Variants.Count == 0))
            {
                foreach (var Variant in BuildVariants(Product))
                    await _dbContext.ProductVariants.AddAsync(Variant);
            }

            await _dbContext.SaveChangesAsync();
        }

        private static IEnumerable<ProductVariant> BuildVariants(Product product)
        {
            var TypeName = product.ProductType?.Name ?? string.Empty;
            var Name = product.Name;
            var Colors = PickColors(Name);
            var Seed = StableSeed(Name);
            var Index = 0;

            int NextStock()
            {
                // Deterministic pseudo-random stock between 0 and 8; the
                // mix naturally includes sold-out (0) and low (1-3) options.
                var Value = (Seed + Index * 37) % 11;
                Index++;
                return Value switch
                {
                    0 => 0,
                    1 => 2,
                    2 => 3,
                    _ => 4 + Value % 5
                };
            }

            if (IsFootwear(Name))
            {
                foreach (var Color in Colors.Take(2))
                    foreach (var Size in new[] { "40", "41", "42", "43", "44", "45" })
                        yield return Variant(product, Size, Color, NextStock());
            }
            else if (TypeName == "Accessories & Footwear")
            {
                if (Name.Contains("Watch") || Name.Contains("Sunglasses"))
                {
                    yield return Variant(product, null, null, 12 + Seed % 20);
                }
                else
                {
                    foreach (var Color in Colors)
                        yield return Variant(product, null, Color, NextStock() + 4);
                }
            }
            else
            {
                foreach (var Color in Colors)
                    foreach (var Size in new[] { "S", "M", "L", "XL" })
                        yield return Variant(product, Size, Color, NextStock());
            }
        }

        private static ProductVariant Variant(Product product, string? size, string? color, int stock)
            => new ProductVariant
            {
                ProductId = product.Id,
                Size = size,
                Color = color,
                StockQuantity = stock
            };

        private static bool IsFootwear(string name)
            => new[] { "Sneakers", "Shoes", "Boots", "Heels" }
                .Any(keyword => name.Contains(keyword, StringComparison.OrdinalIgnoreCase));

        private static List<string> PickColors(string name)
        {
            var KnownColors = new[]
            {
                "White", "Black", "Red", "Blue", "Green", "Camel", "Brown",
                "Beige", "Grey", "Navy", "Pink", "Denim"
            };
            var Palette = new[] { "Black", "White", "Navy", "Beige", "Grey", "Olive", "Burgundy" };

            var Colors = new List<string>();
            foreach (var Color in KnownColors)
            {
                if (name.Contains(Color, StringComparison.OrdinalIgnoreCase))
                    Colors.Add(Color == "Denim" ? "Blue" : Color);
            }

            // Fill up to three colors from the palette, rotated by name so
            // different products offer different combinations.
            var Offset = StableSeed(name) % Palette.Length;
            for (var i = 0; Colors.Count < 3 && i < Palette.Length; i++)
            {
                var Color = Palette[(Offset + i) % Palette.Length];
                if (!Colors.Contains(Color))
                    Colors.Add(Color);
            }

            return Colors;
        }

        private static int StableSeed(string value)
        {
            var Seed = 0;
            foreach (var Character in value)
                Seed = (Seed * 31 + Character) % 100000;
            return Seed;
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
            var FilePath = @"..\E Commerce.Presistance\Data\DataSeed\JsonFiles\" + fileName;
            if (!File.Exists(FilePath)) throw new FileNotFoundException($"File {fileName} Is Not Exists");

            using var dataStream = File.OpenRead(FilePath);

            var data = await JsonSerializer.DeserializeAsync<List<T>>(dataStream, new JsonSerializerOptions()
            {
                PropertyNameCaseInsensitive = true
            });

            return data ?? new List<T>();
        }
    }
}
