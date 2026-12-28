import { DecimalPipe, DatePipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Order, paymentMethodLabel } from '../../core/models';
import { OrderService } from '../../core/services/order.service';
import { StatusBadge } from '../../shared/status-badge';

@Component({
  selector: 'app-orders',
  imports: [RouterLink, DecimalPipe, DatePipe, StatusBadge],
  template: `
    <div class="container">
      <div class="page-head">
        <span class="eyebrow">Your purchases</span>
        <h1>My orders</h1>
      </div>

      @if (loading()) {
        <div class="spinner"></div>
      } @else if (orders().length === 0) {
        <div class="empty-state">
          <h2>No orders yet</h2>
          <p>When you place an order it will show up here.</p>
          <a routerLink="/shop" class="btn btn-accent">Start shopping</a>
        </div>
      } @else {
        <div class="card table-wrap">
          <table class="table">
            <thead>
              <tr><th>Order</th><th>Date</th><th>Items</th><th>Payment</th><th>Total</th><th>Status</th><th></th></tr>
            </thead>
            <tbody>
              @for (order of orders(); track order.id) {
                <tr>
                  <td><strong>#{{ order.id }}</strong></td>
                  <td>{{ order.orderDate | date: 'mediumDate' }}</td>
                  <td>{{ itemCount(order) }}</td>
                  <td>{{ order.paymentMethod === 'Card' ? 'Card' : 'Cash on delivery' }}</td>
                  <td>EGP {{ order.total | number: '1.0-0' }}</td>
                  <td><app-status-badge [status]="order.status" /></td>
                  <td><a [routerLink]="['/orders', order.id]" class="view">View</a></td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </div>
  `,
  styles: `
    .table-wrap { padding: .6rem 1.2rem; overflow-x: auto; }
    .view { font-weight: 600; color: var(--accent); }
  `,
})
export class Orders implements OnInit {
  readonly paymentMethodLabel = paymentMethodLabel;
  private orderService = inject(OrderService);
  orders = signal<Order[]>([]);
  loading = signal(true);

  ngOnInit(): void {
    this.orderService.getMyOrders().subscribe({
      next: (orders) => {
        this.orders.set(orders.sort((a, b) => b.id - a.id));
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  itemCount(order: Order): number {
    return order.items.reduce((sum, i) => sum + i.quantity, 0);
  }
}
