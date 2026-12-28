import { CurrencyPipe } from '@angular/common';
import { Component, inject, OnDestroy, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Order, paymentMethodLabel } from '../../core/models';
import { OrderService } from '../../core/services/order.service';
import { StatusBadge } from '../../shared/status-badge';

@Component({
  selector: 'app-payment-result',
  imports: [RouterLink, CurrencyPipe, StatusBadge],
  template: `
    <div class="container narrow">
      <div class="card result-card">
        @if (checking()) {
          <div class="spinner"></div>
          <h1>Confirming your payment</h1>
          <p>Paymob has received your payment details. We are waiting for the
             confirmation to reach the store, this usually takes a few seconds.</p>
        } @else if (order(); as order) {
          @if (order.status === 'PaymentReceived') {
            <div class="icon success">&#10003;</div>
            <h1>Payment successful</h1>
            <p>Thank you, your payment for order <strong>#{{ order.id }}</strong> is confirmed.</p>
          } @else if (order.status === 'PaymentFailed') {
            <div class="icon failed">&#10005;</div>
            <h1>Payment failed</h1>
            <p>The payment for order <strong>#{{ order.id }}</strong> did not go through.
               You can try again from the order page, no amount was charged.</p>
          } @else {
            <div class="icon pending">?</div>
            <h1>Payment is being confirmed</h1>
            <p>Order <strong>#{{ order.id }}</strong> is still waiting for Paymob's
               confirmation. Check the order page again in a minute.</p>
          }
          <div class="rows">
            <div class="row"><span>Status</span><app-status-badge [status]="order.status" /></div>
            <div class="row"><span>Payment</span><span>{{ paymentMethodLabel(order.paymentMethod) }}</span></div>
            <div class="row"><span>Delivery</span><span>{{ order.deliveryMethod }}</span></div>
            <div class="row total"><span>Total</span><strong>{{ order.total | currency: 'EGP' : 'symbol' : '1.0-0' }}</strong></div>
          </div>
          <div class="actions">
            <a [routerLink]="['/orders', order.id]" class="btn btn-accent">View order</a>
            <a routerLink="/shop" class="btn btn-outline">Continue shopping</a>
          </div>
        } @else {
          <div class="icon pending">?</div>
          <h1>Payment result</h1>
          <p>We could not load the order for this payment. Please check your orders.</p>
          <div class="actions">
            <a routerLink="/orders" class="btn btn-accent">View my orders</a>
            <a routerLink="/shop" class="btn btn-outline">Continue shopping</a>
          </div>
        }
      </div>
    </div>
  `,
  styles: `
    .narrow { max-width: 560px; padding-top: 3rem; }
    .result-card { padding: 2.6rem 2.2rem; text-align: center; }
    .icon { width: 64px; height: 64px; margin: 0 auto 1.2rem; border-radius: 50%; font-size: 2rem; display: grid; place-items: center; }
    .icon.success { background: #e2f2e7; color: var(--success); }
    .icon.failed { background: #fbe7e5; color: var(--danger); }
    .icon.pending { background: #fdf0d5; color: #6b5510; }
    h1 { margin: 0 0 .6rem; }
    p { color: var(--ink-soft); }
    .rows { text-align: left; margin: 1.6rem 0; }
    .row { display: flex; justify-content: space-between; padding: .55rem 0; border-bottom: 1px solid var(--line); }
    .row.total { border-bottom: none; font-size: 1.08rem; }
    .actions { display: flex; gap: .8rem; justify-content: center; flex-wrap: wrap; }
  `,
})
export class PaymentResult implements OnInit, OnDestroy {
  private route = inject(ActivatedRoute);
  private orderService = inject(OrderService);
  readonly paymentMethodLabel = paymentMethodLabel;

  order = signal<Order | null>(null);
  checking = signal(true);
  private timer: ReturnType<typeof setTimeout> | null = null;
  private attempts = 0;

  ngOnInit(): void {
    // Paymob returns the order id we sent as special_reference in
    // merchant_order_id; the order status itself comes from the API,
    // which is only updated by the verified server callback.
    const params = this.route.snapshot.queryParamMap;
    const orderId = Number(
      params.get('merchant_order_id') ?? params.get('orderId') ?? params.get('order_id'),
    );
    if (!orderId) {
      this.checking.set(false);
      return;
    }
    this.poll(orderId);
  }

  ngOnDestroy(): void {
    if (this.timer) clearTimeout(this.timer);
  }

  private poll(orderId: number): void {
    this.orderService.getOrder(orderId).subscribe({
      next: (order) => {
        this.order.set(order);
        this.attempts++;
        const settled = order.status === 'PaymentReceived' || order.status === 'PaymentFailed';
        if (!settled && this.attempts < 10) {
          this.timer = setTimeout(() => this.poll(orderId), 3000);
        } else {
          this.checking.set(false);
        }
      },
      error: () => this.checking.set(false),
    });
  }
}
