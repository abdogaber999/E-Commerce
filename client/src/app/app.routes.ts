import { Routes } from '@angular/router';
import { adminGuard, authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./features/home/home').then((m) => m.Home),
    title: 'Maison — Fashion Store',
  },
  {
    path: 'shop',
    loadComponent: () => import('./features/shop/shop').then((m) => m.Shop),
    title: 'Shop — Maison',
  },
  {
    path: 'shop/:id',
    loadComponent: () => import('./features/product-details/product-details').then((m) => m.ProductDetails),
    title: 'Product — Maison',
  },
  {
    path: 'basket',
    loadComponent: () => import('./features/basket/basket').then((m) => m.BasketPage),
    title: 'Basket — Maison',
  },
  {
    path: 'login',
    loadComponent: () => import('./features/auth/login').then((m) => m.Login),
    title: 'Log in — Maison',
  },
  {
    path: 'register',
    loadComponent: () => import('./features/auth/register').then((m) => m.Register),
    title: 'Create account — Maison',
  },
  {
    path: 'checkout',
    canActivate: [authGuard],
    loadComponent: () => import('./features/checkout/checkout').then((m) => m.Checkout),
    title: 'Checkout — Maison',
  },
  {
    path: 'checkout/success',
    canActivate: [authGuard],
    loadComponent: () => import('./features/checkout/checkout-success').then((m) => m.CheckoutSuccess),
    title: 'Order placed — Maison',
  },
  {
    path: 'checkout/payment-result',
    canActivate: [authGuard],
    loadComponent: () => import('./features/checkout/payment-result').then((m) => m.PaymentResult),
    title: 'Payment result — Maison',
  },
  {
    path: 'orders',
    canActivate: [authGuard],
    loadComponent: () => import('./features/orders/orders').then((m) => m.Orders),
    title: 'My orders — Maison',
  },
  {
    path: 'orders/:id',
    canActivate: [authGuard],
    loadComponent: () => import('./features/orders/order-details').then((m) => m.OrderDetails),
    title: 'Order details — Maison',
  },
  {
    path: 'admin',
    canActivate: [adminGuard],
    loadComponent: () => import('./features/admin/admin-shell').then((m) => m.AdminShell),
    children: [
      {
        path: '',
        loadComponent: () => import('./features/admin/admin-dashboard').then((m) => m.AdminDashboard),
        title: 'Admin — Maison',
      },
      {
        path: 'orders',
        loadComponent: () => import('./features/admin/admin-orders').then((m) => m.AdminOrders),
        title: 'Admin orders — Maison',
      },
      {
        path: 'orders/:id',
        data: { admin: true },
        loadComponent: () => import('./features/orders/order-details').then((m) => m.OrderDetails),
        title: 'Admin order details — Maison',
      },
      {
        path: 'products',
        loadComponent: () => import('./features/admin/admin-products').then((m) => m.AdminProducts),
        title: 'Admin products — Maison',
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
