# Maison — Angular Storefront

Angular frontend for the E-Commerce API in this repository: a fashion storefront
with catalog browsing, basket, checkout (cash on delivery and Stripe card
payments in test mode), order history, and an admin area.

## Run locally

1. Start the API first (from the repository root):

   ```bash
   dotnet run --project "E-Commerce.Web/E-Commerce.Web.csproj"
   ```

   The API listens on `https://localhost:7234` and allows CORS from
   `http://localhost:4200`.

2. Install dependencies and start the client:

   ```bash
   cd client
   npm install
   npm start
   ```

3. Open `http://localhost:4200`.

## Configuration

`src/environments/environment.ts` holds the API base URL and the Stripe
publishable key. Card payments stay disabled (with a clear message at
checkout) until a Stripe test publishable key (`pk_test_...`) is set there and
the matching secret key is configured on the API. Cash on delivery works
without any Stripe keys. Use the test card `4242 4242 4242 4242` with any
future expiry date and any CVC.

## Demo accounts

The API seeds two demo accounts; the login page can fill them in with one click:

| Email | Password | Role |
| --- | --- | --- |
| `demo@ecommerce.local` | `Demo@12345` | Customer |
| `admin@ecommerce.local` | `Admin@12345` | DemoAdmin (view-only) |

## Features

- Home page with featured products, categories, and brands
- Shop with search, brand/category filters, sorting, and pagination
- Product details with quantity selection and related products
- Basket stored through the API (Redis), with quantity editing
- Login/register with JWT, route guards, and an auth interceptor
- Checkout with shipping address, delivery methods, cash on delivery, and
  Stripe Elements card payment
- Order history and order details
- Admin dashboard with store stats, order management (status changes for real
  Admin accounts only), and a product list
