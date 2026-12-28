import { DecimalPipe, DatePipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Order, OrderStatus, paymentMethodLabel } from '../../core/models';
import { AccountService } from '../../core/services/account.service';
import { OrderService } from '../../core/services/order.service';
import { apiErrorMessage, ToastService } from '../../core/services/toast.service';
import { StatusBadge } from '../../shared/status-badge';

@Component({
  selector: 'app-admin-orders',
  imports: [RouterLink, FormsModule, DecimalPipe, DatePipe, StatusBadge],
  template: `
    @if (loading()) {
      <div class="spinner"></div>
    } @else if (orders().length === 0) {
      <div class="empty-state"><h2>No orders yet</h2><p>Orders placed in the store will appear here.</p></div>
    } @else {
      <div class="card table-wrap">
        <table class="table">
          <thead>
            <tr><th>Order</th><th>Customer</th><th>Date</th><th>Payment</th><th>Total</th><th>Status</th><th>Update status</th><th></th></tr>
          </thead>
          <tbody>
            @for (order of orders(); track order.id) {
              <tr>
                <td><strong>#{{ order.id }}</strong></td>
                <td>{{ order.buyerEmail }}</td>
                <td>{{ order.orderDate | date: 'mediumDate' }}</td>
                <td>{{ order.paymentMethod === 'Card' ? 'Card' : 'Cash on delivery' }}</td>
                <td>EGP {{ order.total | number: '1.0-0' }}</td>
                <td><app-status-badge [status]="order.status" /></td>
                <td>
                  <select class="input status-select" [ngModel]="order.status"
                          [disabled]="!account.isAdmin()"
                          [title]="account.isAdmin() ? 'Change order status' : 'View-only demo admin cannot change orders'"
                          (ngModelChange)="changeStatus(order, $event)">
                    @for (status of statuses; track status) {
                      <option [value]="status">{{ statusLabel(status) }}</option>
                    }
                  </select>
                </td>
                <td><a [routerLink]="['/admin/orders', order.id]" class="view">View</a></td>
              </tr>
            }
          </tbody>
        </table>
      </div>
      @if (!account.isAdmin()) {
        <p class="note">Status controls are disabled for the view-only demo admin account.</p>
      }
    }
  `,
  styles: `
    .table-wrap { padding: .6rem 1.2rem; overflow-x: auto; }
    .status-select { width: 170px; padding: .45rem .6rem; font-size: .88rem; }
    .view { font-weight: 600; color: var(--accent); }
    .note { color: var(--ink-soft); font-size: .9rem; }
  `,
})
export class AdminOrders implements OnInit {
  readonly paymentMethodLabel = paymentMethodLabel;
  account = inject(AccountService);
  private orderService = inject(OrderService);
  private toast = inject(ToastService);
  orders = signal<Order[]>([]);
  loading = signal(true);
  statuses: OrderStatus[] = ['Pending', 'PaymentReceived', 'PaymentFailed', 'Shipped', 'Delivered', 'Cancelled'];

  ngOnInit(): void {
    this.orderService.getAllOrders().subscribe({
      next: (orders) => {
        this.orders.set(orders.sort((a, b) => b.id - a.id));
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  statusLabel(status: OrderStatus): string {
    if (status === 'PaymentReceived') return 'Paid';
    if (status === 'PaymentFailed') return 'Payment failed';
    return status;
  }

  changeStatus(order: Order, status: OrderStatus): void {
    if (status === order.status) return;
    this.orderService.updateOrderStatus(order.id, status).subscribe({
      next: (updated) => {
        this.orders.update((list) => list.map((o) => (o.id === updated.id ? updated : o)));
        this.toast.success(`Order #${order.id} is now ${this.statusLabel(status)}.`);
      },
      error: (err) => {
        this.toast.error(apiErrorMessage(err, 'Could not update the order status.'));
        this.orders.update((list) => [...list]);
      },
    });
  }
}
