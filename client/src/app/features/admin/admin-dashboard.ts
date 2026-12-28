import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Order } from '../../core/models';
import { OrderService } from '../../core/services/order.service';
import { ProductService } from '../../core/services/product.service';
import { StatusBadge } from '../../shared/status-badge';

@Component({
  selector: 'app-admin-dashboard',
  imports: [RouterLink, CurrencyPipe, DatePipe, StatusBadge],
  template: `
    @if (loading()) {
      <div class="spinner"></div>
    } @else {
      <div class="stats">
        <div class="stat card"><span class="stat-label">Orders</span><strong>{{ orders().length }}</strong></div>
        <div class="stat card"><span class="stat-label">Revenue</span><strong>{{ revenue() | currency: 'EGP' : 'symbol' : '1.0-0' }}</strong></div>
        <div class="stat card"><span class="stat-label">Pending orders</span><strong>{{ pendingCount() }}</strong></div>
        <div class="stat card"><span class="stat-label">Products</span><strong>{{ productCount() }}</strong></div>
      </div>

      <div class="section-head">
        <h2>Recent orders</h2>
        <a routerLink="/admin/orders" class="view-all">All orders &rarr;</a>
      </div>
      @if (recentOrders().length === 0) {
        <div class="empty-state"><h2>No orders yet</h2><p>Orders placed in the store will appear here.</p></div>
      } @else {
        <div class="card table-wrap">
          <table class="table">
            <thead><tr><th>Order</th><th>Customer</th><th>Date</th><th>Total</th><th>Status</th><th></th></tr></thead>
            <tbody>
              @for (order of recentOrders(); track order.id) {
                <tr>
                  <td><strong>#{{ order.id }}</strong></td>
                  <td>{{ order.buyerEmail }}</td>
                  <td>{{ order.orderDate | date: 'mediumDate' }}</td>
                  <td>{{ order.total | currency: 'EGP' : 'symbol' : '1.0-0' }}</td>
                  <td><app-status-badge [status]="order.status" /></td>
                  <td><a [routerLink]="['/admin/orders', order.id]" class="view">View</a></td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    }
  `,
  styles: `
    .stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1.2rem; margin-bottom: 2.2rem; }
    .stat { padding: 1.4rem 1.5rem; display: flex; flex-direction: column; gap: .3rem; }
    .stat-label { font-size: .76rem; text-transform: uppercase; letter-spacing: .12em; color: var(--ink-soft); font-weight: 700; }
    .stat strong { font-family: var(--font-display); font-size: 2rem; }
    .section-head { display: flex; justify-content: space-between; align-items: center; }
    .section-head h2 { font-size: 1.6rem; }
    .view-all, .view { font-weight: 600; color: var(--accent); }
    .table-wrap { padding: .6rem 1.2rem; overflow-x: auto; }
  `,
})
export class AdminDashboard implements OnInit {
  private orderService = inject(OrderService);
  private productService = inject(ProductService);
  orders = signal<Order[]>([]);
  productCount = signal(0);
  loading = signal(true);

  revenue = computed(() =>
    this.orders()
      .filter((o) => o.status !== 'Cancelled' && o.status !== 'PaymentFailed')
      .reduce((sum, o) => sum + o.total, 0),
  );
  pendingCount = computed(() => this.orders().filter((o) => o.status === 'Pending').length);
  recentOrders = computed(() => [...this.orders()].sort((a, b) => b.id - a.id).slice(0, 5));

  ngOnInit(): void {
    this.orderService.getAllOrders().subscribe({
      next: (orders) => {
        this.orders.set(orders);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
    this.productService.getProducts({ pageIndex: 1, pageSize: 1 }).subscribe({
      next: (res) => this.productCount.set(res.count),
    });
  }
}
