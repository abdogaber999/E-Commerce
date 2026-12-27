# E-Commerce API

A layered e-commerce backend built with ASP.NET Core 8, Entity Framework Core, SQL Server, and Redis. The project is being developed as a full-stack portfolio project, with an Angular storefront planned on top of this API.

## Current Features

- Product catalog with brands and product types
- Product search, filtering, sorting, and pagination using the Specification pattern
- User registration and login with ASP.NET Core Identity and JWT
- Optional demo login so visitors can explore the showcase without registering first
- Customer, Admin, and view-only DemoAdmin roles
- Customer basket stored in Redis
- Redis response caching for product listing
- Repository and Unit of Work patterns
- AutoMapper DTO mapping
- Centralized exception handling and consistent API error responses
- Result pattern for service-level success and failure handling
- Database migration and seed data on startup
- Swagger/OpenAPI documentation in development

## Architecture

The solution follows a layered architecture:

| Project | Responsibility |
| --- | --- |
| `E Commerce.Domain` | Entities and contracts |
| `E Commerce.Presistance` | EF Core persistence, repositories, specifications evaluation, and data seeding |
| `E Commerce.Services Abstraction` | Service interfaces |
| `E Commerce.Services` | Business logic and mapping profiles |
| `E Commerce.Presentation` | API controllers and presentation attributes |
| `E Commerce.Shared` | DTOs, query parameters, pagination, and shared result types |
| `E-Commerce.Web` | ASP.NET Core host, dependency injection, middleware, and configuration |

## Tech Stack

- C# and ASP.NET Core 8 Web API
- Entity Framework Core
- SQL Server
- Redis with StackExchange.Redis
- AutoMapper
- Swagger/OpenAPI
- ASP.NET Core Identity with JWT bearer authentication

## API Overview

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/Products` | List products with search, filtering, sorting, and pagination |
| `GET` | `/api/Products/{id}` | Get a product by id |
| `GET` | `/api/Products/brands` | List product brands |
| `GET` | `/api/Products/types` | List product types |
| `GET` | `/api/Baskets?id={id}` | Get a customer basket |
| `POST` | `/api/Baskets` | Create or update a customer basket |
| `DELETE` | `/api/Baskets/{id}` | Delete a customer basket |
| `POST` | `/api/Account/Register` | Register a new customer account |
| `POST` | `/api/Account/Login` | Login and get a JWT |
| `POST` | `/api/Account/DemoLogin` | Login as the demo customer (only when demo mode is enabled) |
| `GET` | `/api/Account` | Get the current user (requires a JWT) |

## Getting Started

### Prerequisites

- .NET 8 SDK
- SQL Server
- Redis

### Configuration

Set the connection strings for your local environment in `E-Commerce.Web/appsettings.Development.json` or through user secrets/environment variables:

```json
{
  "ConnectionStrings": {
    "DefaultConnection": "Server=.;Database=ECommerce;Trusted_Connection=True;TrustServerCertificate=True;",
    "IdentityConnection": "Server=.;Database=ECommerceIdentity;Trusted_Connection=True;TrustServerCertificate=True;",
    "RedisConnection": "localhost:6379"
  }
}
```

Authentication uses a separate identity database (`IdentityConnection`) and a JWT signing key. Set `JwtSettings:Key` to a long random value through user secrets or environment variables outside development. To seed an admin account on first run, also set `AdminUser:Email` and `AdminUser:Password` the same way; leave them empty to skip admin seeding.

Demo mode lets visitors explore the store without registering: when `DemoMode:Enabled` is `true`, `POST /api/Account/DemoLogin` signs in a shared demo customer account and returns a JWT, so the storefront can enter the demo automatically. It is enabled in `appsettings.Development.json` for showcase deployments and disabled by default in `appsettings.json`; when disabled, the endpoint returns `404`. Set `DemoMode:Enabled` to `false` to turn it off. Regular registration and login work either way.

The demo accounts are seeded on startup while demo mode is enabled, and they can also be used through the normal login endpoint. They are demo-only accounts for exploring the showcase:

| Email | Password | Role |
| --- | --- | --- |
| `demo@ecommerce.local` | `Demo@12345` | Customer |
| `admin@ecommerce.local` | `Admin@12345` | DemoAdmin |

The demo admin account has the view-only `DemoAdmin` role: it can open the admin area and read its data, but management actions (creating, updating, or deleting) require a real `Admin` account. Admin endpoints allow `Admin` and `DemoAdmin` for reads, and `Admin` only for changes.

Do not commit real credentials or production secrets.

### Run

```bash
dotnet restore E-CommerceSolution.sln
dotnet run --project "E-Commerce.Web/E-Commerce.Web.csproj"
```

In development, open the Swagger UI at `/swagger` on the running API host. The application applies database migrations and seeds initial data on startup.

## Roadmap

- [x] Authentication and authorization with ASP.NET Core Identity and JWT
- [ ] Orders, delivery methods, and checkout flow
- [ ] Stripe payments in test mode with webhooks, plus cash on delivery
- [ ] Angular storefront and admin area
- [ ] Coupons, wishlist, and product reviews
- [ ] Unit and integration tests
- [ ] Docker Compose and GitHub Actions CI

## Author

Built by [Abdelrahman Gaber](https://github.com/abdogaber999).
