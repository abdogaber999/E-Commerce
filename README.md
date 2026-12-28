# E-Commerce — ASP.NET Core API and Angular Storefront

A full-stack e-commerce project: a layered ASP.NET Core 8 API (Entity Framework Core, SQL Server, Redis) with an Angular storefront and admin area in the `client` folder. Built as a portfolio project that can be tried end to end with the seeded demo accounts below.

## Live Demo

- Store: https://ecommerce-abdelrahman.pages.dev/
- API: https://ecommerce-abdelrahman.doasp.net/health
- Demo customer: `demo@ecommerce.local` / `Demo@12345`
- Demo admin (view-only): `admin@ecommerce.local` / `Admin@12345`

## Current Features

- Product catalog seeded with 56 products across 12 brands and 5 product types
- Product offers with old/new pricing and discount percentages, showcased in an auto-rotating slider on the home page
- Product search, filtering, sorting, and pagination using the Specification pattern
- User registration and login with ASP.NET Core Identity and JWT
- Seeded demo accounts so visitors can log in and try the app right away
- Customer, Admin, and view-only DemoAdmin roles
- Product variants with size and color options, each with its own stock — a size or color can sell out while the product is still available, and low-stock options are highlighted on the product page
- Customer basket stored in Redis
- Orders with delivery methods, shipping address, and order history
- Product inventory: variant stock is reserved when an order is placed, released on cancellation or failed payment, and products with 10 or fewer left in total show an "Only X left" badge in the store
- Card payments through Paymob (test mode, Unified Checkout) and Stripe (test mode) with verified callbacks/webhooks, plus cash on delivery
- Admin order management with a view-only DemoAdmin role
- Redis response caching for product listing
- Repository and Unit of Work patterns
- AutoMapper DTO mapping
- Centralized exception handling and consistent API error responses
- Result pattern for service-level success and failure handling
- Database migration and seed data on startup
- Swagger/OpenAPI documentation in development
- Angular storefront: home, shop with search/filters/sorting/pagination, product details, basket, checkout, and order history
- Angular admin area: dashboard stats, order management, and product list (view-only for the demo admin)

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
| `client` | Angular storefront and admin area |

## Tech Stack

- C# and ASP.NET Core 8 Web API
- Entity Framework Core
- SQL Server
- Redis with StackExchange.Redis
- AutoMapper
- Swagger/OpenAPI
- ASP.NET Core Identity with JWT bearer authentication
- Stripe.net and the Paymob Intention API for card payments
- Angular with standalone components, signals, and reactive forms
- Stripe Elements for card entry at checkout

## API Overview

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/Products` | List products with search, filtering, sorting, and pagination |
| `GET` | `/api/Products/{id}` | Get a product by id |
| `GET` | `/api/Products/offers` | List discounted products, biggest discount first |
| `GET` | `/api/Products/brands` | List product brands |
| `GET` | `/api/Products/types` | List product types |
| `GET` | `/api/Baskets?id={id}` | Get a customer basket |
| `POST` | `/api/Baskets` | Create or update a customer basket |
| `DELETE` | `/api/Baskets/{id}` | Delete a customer basket |
| `POST` | `/api/Account/Register` | Register a new customer account |
| `POST` | `/api/Account/Login` | Login and get a JWT |
| `GET` | `/api/Account` | Get the current user (requires a JWT) |
| `GET` | `/api/Orders/DeliveryMethods` | List delivery methods |
| `POST` | `/api/Orders` | Create an order from a basket (requires a JWT) |
| `GET` | `/api/Orders` | List the current user's orders (requires a JWT) |
| `GET` | `/api/Orders/{id}` | Get one of the current user's orders (requires a JWT) |
| `POST` | `/api/Payments/{basketId}` | Create or update a Stripe PaymentIntent for a basket (requires a JWT) |
| `POST` | `/api/Payments/webhook` | Stripe webhook for payment confirmation |
| `POST` | `/api/Payments/paymob/{orderId}` | Create a Paymob checkout for a pending Paymob order (requires a JWT) |
| `POST` | `/api/Payments/paymob/callback` | Paymob transaction processed callback (HMAC verified) |
| `GET` | `/api/Admin/Orders` | List all orders (Admin or DemoAdmin) |
| `PATCH` | `/api/Admin/Orders/{id}/Status` | Update an order status (Admin only) |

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

Two demo accounts are seeded on startup so visitors can log in and try the app without registering first. Use them through the normal login endpoint:

| Email | Password | Role |
| --- | --- | --- |
| `demo@ecommerce.local` | `Demo@12345` | Customer |
| `admin@ecommerce.local` | `Admin@12345` | DemoAdmin |

The demo admin account has the view-only `DemoAdmin` role: it can open the admin area and read its data, but management actions (creating, updating, or deleting) require a real `Admin` account. Admin endpoints allow `Admin` and `DemoAdmin` for reads, and `Admin` only for changes.

These are demo accounts for trying the app only. Change or remove them before any real deployment, and do not commit real credentials or production secrets.

### Payments

Checkout supports cash on delivery and card payments through Paymob or Stripe, both in test mode. Order totals are always calculated on the server from database prices and the selected delivery method.

### Paymob (card payments in Egypt)

Paymob is the card option that completes in the live demo, since Stripe does not onboard businesses in Egypt. The API creates a Paymob payment intention for the saved order (the order id is sent as `special_reference`), the customer pays on Paymob's hosted Unified Checkout page, and the order is marked as paid only after the HMAC-verified transaction processed callback confirms it. The browser redirect back to `/checkout/payment-result` is for display only; that page reads the order status from the API.

To enable it, create a free Paymob account, keep the dashboard in **Test mode**, and set the test values through user secrets or environment variables (never commit real keys):

| Setting | Environment variable | Where to find it |
| --- | --- | --- |
| `PaymobSettings:SecretKey` | `PaymobSettings__SecretKey` | Dashboard → Settings → API Keys (test secret key, `sk_test_...`) |
| `PaymobSettings:PublicKey` | `PaymobSettings__PublicKey` | Dashboard → Settings → API Keys (test public key, `pk_test_...`) |
| `PaymobSettings:HmacSecret` | `PaymobSettings__HmacSecret` | Dashboard → Settings → Account Info (HMAC secret) |
| `PaymobSettings:CardIntegrationId` | `PaymobSettings__CardIntegrationId` | Dashboard → Developers → Payment Integrations (test online card integration id) |
| `PaymobSettings:NotificationUrl` | `PaymobSettings__NotificationUrl` | Public API URL + `/api/Payments/paymob/callback` |
| `PaymobSettings:ClientUrl` | `PaymobSettings__ClientUrl` | Public Angular URL, used for the payment result redirect |

The secret key and the card integration id must both be test mode (or both live); mixing them makes Paymob reject the intention. In the Paymob dashboard, also set the integration's transaction processed callback to the same notification URL. For local testing the callback needs a public HTTPS tunnel (for example `cloudflared tunnel --url https://localhost:7234`) because Paymob cannot call `localhost`.

Pay with a Paymob test card to complete a trial purchase: Visa `4111 1111 1111 1111` or Mastercard `5123 4567 8901 2346`, expiry `01/39`, CVV `123`. Without Paymob settings configured, choosing Paymob at checkout returns a clear error and cash on delivery orders still work; a pending Paymob order can be paid later from its order details page.

### Stripe

Order totals are always calculated on the server from database prices and the selected delivery method. For card orders, the API creates a Stripe PaymentIntent and returns its client secret; the order is marked as paid only after Stripe confirms the payment through the webhook.

To try card payments, create a free Stripe account, switch the dashboard to test mode, and set the test keys through user secrets or environment variables (never commit real keys):

```json
{
  "StripeSettings": {
    "PublishableKey": "pk_test_...",
    "SecretKey": "sk_test_...",
    "WebhookSecret": "whsec_..."
  }
}
```

For local webhook testing, forward events with the Stripe CLI and use the webhook secret it prints:

```bash
stripe listen --forward-to https://localhost:7234/api/Payments/webhook
```

Use the test card `4242 4242 4242 4242` with any future expiry date and any CVC to complete a test purchase. Without Stripe keys configured, card payment endpoints return a clear error and cash on delivery orders still work.

### Run

```bash
dotnet restore E-CommerceSolution.sln
dotnet run --project "E-Commerce.Web/E-Commerce.Web.csproj"
```

In development, open the Swagger UI at `/swagger` on the running API host. The application applies database migrations and seeds initial data on startup.

Stock is stored per product variant (size/color), not on the product itself: `ProductDTO.stockQuantity` is the sum of a product's variants, and the `StockQuantity` values in the catalog seed (`products.json`) are each product's total seed stock, split across its variants when they are first seeded. If your database predates offers and variants, add one migration for the combined schema change (the `OldPrice` column, the `ProductVariants` table, and the variant snapshot columns on order items) instead of separate migrations per feature:

```
Add-Migration ProductOffersAndVariants -Context StoreDbContext -Project "E Commerce.Persistence" -StartupProject E-Commerce.Web -OutputDir Data/Migrations
```

### Run the Angular client

With the API running on `https://localhost:7234` (CORS is enabled for the Angular dev server):

```bash
cd client
npm install
npm start
```

Then open `http://localhost:4200`. Log in with one of the demo accounts above — the login page can fill them in with one click — add products to the basket, and check out with cash on delivery, or with the Stripe test card once test keys are configured (the publishable key goes in `client/src/environments/environment.ts`). See `client/README.md` for details.

## Live Demo Deployment

The project is ready to deploy on free tiers with no credit card: the Angular
client on Cloudflare Pages, the API as a Docker web service on Render, PostgreSQL
on Neon, and Redis on Upstash. Local development keeps using SQL Server and a
local Redis; the hosted demo switches the database provider with the
`DatabaseProvider=Postgres` environment variable. See
[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for the step-by-step guide and the
environment variables each service needs.

Note: the free API host sleeps after a period without visitors, so the first
request can take up to a minute while it wakes up. The client shows a short
message while that happens.

## Roadmap

- [x] Authentication and authorization with ASP.NET Core Identity and JWT
- [x] Orders, delivery methods, and checkout flow
- [x] Stripe and Paymob payments in test mode with verified callbacks, plus cash on delivery
- [x] Angular storefront and admin area
- [x] Product inventory with low-stock indicators
- [x] Product offers with old/new pricing and a home page offers slider
- [x] Product variants (size/color) with per-variant stock
- [ ] Coupons, wishlist, and product reviews
- [ ] Unit and integration tests
- [x] Free hosted demo deployment (Render, Neon, Upstash, Cloudflare Pages)
- [ ] Docker Compose and GitHub Actions CI

## Author

Built by [Abdelrahman Gaber](https://github.com/abdogaber999).
