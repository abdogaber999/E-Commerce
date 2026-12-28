import { CurrencyPipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Order, paymentMethodLabel } from '../../core/models';
import { OrderService } from '../../core/services/order.service';
import { StatusBadge } from '../../shared/status-badge';

@Component({
  selector: 'app-checkout-success',
  imports: [RouterLink, CurrencyPipe, StatusBadge],
  template: `
    <div class="container narrow">
      <div class="card success-card">
        <div class="check">&#10003;</div>
        <h1>Thank you for your order</h1>
        @if (order(); as order) {
          <p>Order <strong>#{{ order.id }}</strong> has been placed successfully.</p>
          <div class="rows">
            <div class="row"><span>Status</span><app-status-badge [status]="order.status" /></div>
            <div class="row"><span>Payment</span><span>{{ paymentMethodLabel(order.paymentMethod) }}</span></div>
            <div class="row"><span>Delivery</span><span>{{ order.deliveryMethod }}</span></div>
            <div class="row total"><span>Total</span><strong>{{ order.total | currency: 'EGP' : 'symbol' : '1.0-0' }}</strong></div>
          </div>
        } @else {
          <p>Your order has been placed successfully.</p>
        }
        <div class="actions">
          <a routerLink="/orders" class="btn btn-accent">View my orders</a>
          <a routerLink="/shop" class="btn btn-outline">Continue shopping</a>
        </div>
      </div>
    </div>
  `,
  styles: `
    .narrow { max-width: 560px; padding-top: 3rem; }
    .success-card { padding: 2.6rem 2.2rem; text-align: center; }
    .check { width: 64px; height: 64px; margin: 0 auto 1.2rem; border-radius: 50%; background: #e2f2e7; color: var(--success); font-size: 2rem; display: grid; place-items: center; }
    h1 { margin: 0 0 .6rem; }
    p { color: var(--ink-soft); }
    .rows { text-align: left; margin: 1.6rem 0; }
    .row { display: flex; justify-content: space-between; padding: .55rem 0; border-bottom: 1px solid var(--line); }
    .row.total { border-bottom: none; font-size: 1.08rem; }
    .actions { display: flex; gap: .8rem; justify-content: center; flex-wrap: wrap; }
  `,
})
export class CheckoutSuccess implements OnInit {
  readonly paymentMethodLabel = paymentMethodLabel;
  private route = inject(ActivatedRoute);
  private orderService = inject(OrderService);
  order = signal<Order | null>(null);

  ngOnInit(): void {
    const orderId = Number(this.route.snapshot.queryParamMap.get('orderId'));
    if (orderId) {
      this.orderService.getOrder(orderId).subscribe({
        next: (order) => this.order.set(order),
        error: () => undefined,
      });
    }
  }
}
