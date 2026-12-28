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
            var ExistingProducts = await _dbContext.Products.ToListAsync();

            foreach (var Product in Products)
            {
                var Existing = ExistingProducts.FirstOrDefault(product =>
                    string.Equals(product.Name, Product.Name, StringComparison.OrdinalIgnoreCase));

                if (Existing is not null)
                {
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

        // Every product gets purchasable options with their own stock:
        // clothing has sizes and colors, footwear has shoe sizes and
        // colors, accessories have colors only (or a single variant).
        // Stock lives on the variants; the StockQuantity in products.json
        // is the product's total seed stock and is split across its
        // variants, so the product total (and the low-stock badge, which
        // reads that total) matches the catalog seed while individual
        // sizes/colors can still be sold out or low. Generation is
        // deterministic from the product name, so fresh and existing
        // databases end up with the same options. Products that already
        // have variants are left alone, so restarts never reset stock.
        private async Task SeedVariantsAsync()
        {
            var SeedStock = await ReadSeedDataAsync<ProductSeedStock>("products.json");
            var Totals = SeedStock
                .GroupBy(seed => seed.Name, StringComparer.OrdinalIgnoreCase)
                .ToDictionary(group => group.Key, group => group.First().StockQuantity,
                    StringComparer.OrdinalIgnoreCase);

            var Products = await _dbContext.Products
                .Include(product => product.ProductType)
                .Include(product => product.Variants)
                .ToListAsync();

            foreach (var Product in Products.Where(product => product.Variants.Count == 0))
            {
                var Total = Totals.TryGetValue(Product.Name, out var SeedTotal)
                    ? SeedTotal
                    : 24;
                foreach (var Variant in BuildVariants(Product, Total))
                    await _dbContext.ProductVariants.AddAsync(Variant);
            }

            await _dbContext.SaveChangesAsync();
        }

        // Just the fields of products.json that variant seeding needs:
        // the product itself no longer carries a stock column.
        private sealed class ProductSeedStock
        {
            public string Name { get; set; } = default!;
            public int StockQuantity { get; set; }
        }

        private static IEnumerable<ProductVariant> BuildVariants(Product product, int totalStock)
        {
            var TypeName = product.ProductType?.Name ?? string.Empty;
            var Name = product.Name;
            var Colors = PickColors(Name);
            var Options = new List<(string? Size, string? Color)>();

            if (IsFootwear(Name))
            {
                foreach (var Color in Colors.Take(2))
                    foreach (var Size in new[] { "40", "41", "42", "43", "44", "45" })
                        Options.Add((Size, Color));
            }
            else if (TypeName == "Accessories & Footwear")
            {
                if (Name.Contains("Watch") || Name.Contains("Sunglasses"))
                {
                    Options.Add((null, null));
                }
                else
                {
                    foreach (var Color in Colors)
                        Options.Add((null, Color));
                }
            }
            else
            {
                foreach (var Color in Colors)
                    foreach (var Size in new[] { "S", "M", "L", "XL" })
                        Options.Add((Size, Color));
            }

            var Stocks = SplitStock(totalStock, Options.Count, StableSeed(Name));
            for (var i = 0; i < Options.Count; i++)
                yield return Variant(product, Options[i].Size, Options[i].Color, Stocks[i]);
        }

        // Splits a product's total seed stock across its variants with
        // deterministic weights. Some weights are zero, so a few
        // size/color combinations start out sold out and others low,
        // while the variant stocks always add up to the product total.
        private static int[] SplitStock(int totalStock, int variantCount, int seed)
        {
            if (variantCount <= 1)
                return new[] { Math.Max(totalStock, 0) };

            var Weights = new int[variantCount];
            for (var i = 0; i < variantCount; i++)
            {
                var Value = (seed + i * 37) % 11;
                Weights[i] = Value switch
                {
                    0 => 0,
                    1 => 2,
                    2 => 3,
                    _ => 4 + Value % 3
                };
            }

            var WeightSum = Weights.Sum();
            var Stocks = new int[variantCount];
            var Remainders = new double[variantCount];
            for (var i = 0; i < variantCount; i++)
            {
                var Share = (double)Math.Max(totalStock, 0) * Weights[i] / WeightSum;
                Stocks[i] = (int)Math.Floor(Share);
                Remainders[i] = Share - Stocks[i];
            }

            // Hand out what is left, one each to the largest remainders,
            // never to a sold-out (zero-weight) variant.
            var Left = Math.Max(totalStock, 0) - Stocks.Sum();
            foreach (var i in Enumerable.Range(0, variantCount)
                         .OrderByDescending(index => Remainders[index])
                         .ThenBy(index => index))
            {
                if (Left == 0)
                    break;
                if (Weights[i] == 0)
                    continue;
                Stocks[i]++;
                Left--;
            }

            return Stocks;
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
