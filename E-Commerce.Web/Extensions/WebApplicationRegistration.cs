using E_Commerce.Domain.Contracts;
using E_Commerce.Persistence.Data.DbContexts;
using Microsoft.EntityFrameworkCore;
using System.Threading.Tasks;

namespace E_Commerce.Web.Extensions
{
    public static class WebApplicationRegistration
    {
        public static async Task<WebApplication> MigrateDatabaseAsync(this WebApplication app)
        {
            await using var Scope = app.Services.CreateAsyncScope();
            var dbContextService = Scope.ServiceProvider.GetRequiredService<StoreDbContext>();
            var identityDbContextService = Scope.ServiceProvider.GetRequiredService<AppIdentityDbContext>();

            if (dbContextService.Database.ProviderName?.Contains("Npgsql") == true)
            {
                // The committed migrations are SQL Server migrations. On
                // PostgreSQL (the free hosted demo) the schema is created
                // directly from the model instead; the seed data below then
                // fills a fresh database exactly like it does locally.
                await dbContextService.Database.EnsureCreatedAsync();
                await identityDbContextService.Database.EnsureCreatedAsync();
                return app;
            }

            var PendingMigrations = await dbContextService.Database.GetPendingMigrationsAsync();
            if (PendingMigrations.Any())
              await dbContextService.Database.MigrateAsync();

            var PendingIdentityMigrations = await identityDbContextService.Database.GetPendingMigrationsAsync();
            if (PendingIdentityMigrations.Any())
              await identityDbContextService.Database.MigrateAsync();

            return app;
        }

        public static async Task<WebApplication> SeedDatabaseAsync(this WebApplication app)
        {
            await using var Scope = app.Services.CreateAsyncScope();
            var DataInitializerService = Scope.ServiceProvider.GetRequiredService<IDataInitializer>();
            await DataInitializerService.InitializeAsync();
            return app;
        }
    }
}
