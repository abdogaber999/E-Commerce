import { DecimalPipe, DatePipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Order, paymentMethodLabel } from '../../core/models';
import { OrderService } from '../../core/services/order.service';
import { StatusBadge } from '../../shared/status-badge';

@Component({
  selector: 'app-order-details',
  imports: [RouterLink, DecimalPipe, DatePipe, StatusBadge, FormsModule],
  template: `
    <div class="container">
      @if (loading()) {
        <div class="spinner"></div>
      } @else if (!order()) {
        <div class="empty-state">
          <h2>Order not found</h2>
          <a routerLink="/orders" class="btn">Back to my orders</a>
        </div>
      } @else {
        <a [routerLink]="backLink()" class="back">&larr; {{ backLabel() }}</a>
        <div class="head">
          <h1>Order #{{ order()!.id }}</h1>
          <app-status-badge [status]="order()!.status" />
        </div>
        <p class="meta">
          Placed on {{ order()!.orderDate | date: 'medium' }} by {{ order()!.buyerEmail }}
        </p>

        <div class="layout">
          <div class="card items">
            @for (item of order()!.items; track $index) {
              <div class="item">
                <img [src]="item.pictureUrl" [alt]="item.productName" />
                <div class="item-info">
                  <span class="item-name">{{ item.productName }}</span>
                  @if (item.size || item.color) {
                    <span class="variant">{{ item.size }}@if (item.size && item.color) { &middot; }{{ item.color }}</span>
                  }
                  <span class="item-meta">EGP {{ item.price | number: '1.0-0' }} &times; {{ item.quantity }}</span>
                </div>
                <strong>EGP {{ item.price * item.quantity | number: '1.0-0' }}</strong>
              </div>
            }
          </div>

          <aside class="card summary">
            <h2>Summary</h2>
            <div class="row"><span>Subtotal</span><span>EGP {{ order()!.subtotal | number: '1.0-0' }}</span></div>
            <div class="row"><span>Delivery ({{ order()!.deliveryMethod }})</span><span>EGP {{ order()!.deliveryCost | number: '1.0-0' }}</span></div>
            <div class="row total"><span>Total</span><strong>EGP {{ order()!.total | number: '1.0-0' }}</strong></div>
            <hr />
            <h3>Payment</h3>
            <p>{{ paymentMethodLabel(order()!.paymentMethod) }}</p>
            @if (!isAdmin() && order()!.paymentMethod === 'Paymob'
              && (order()!.status === 'Pending' || order()!.status === 'PaymentFailed')) {
              <div class="pay-again">
                <label for="payPhone">Phone number</label>
                <input id="payPhone" class="input" [(ngModel)]="phoneNumber"
                       placeholder="01xxxxxxxxx" autocomplete="tel" />
                <button type="button" class="btn btn-accent" (click)="payWithPaymob()"
                        [disabled]="paying() || !phoneNumber.trim()">
                  {{ paying() ? 'Redirecting...' : 'Pay now with Paymob' }}
                </button>
                @if (payError()) { <p class="pay-error">{{ payError() }}</p> }
              </div>
            }
            <h3>Shipping address</h3>
            <p>
              {{ order()!.shippingAddress.firstName }} {{ order()!.shippingAddress.lastName }}<br />
              {{ order()!.shippingAddress.street }}<br />
              {{ order()!.shippingAddress.city }}, {{ order()!.shippingAddress.country }}
            </p>
          </aside>
        </div>
      }
    </div>
  `,
  styles: `
    .back { display: inline-block; margin: 1.6rem 0 .6rem; font-weight: 600; color: var(--accent); }
    .head { display: flex; align-items: center; gap: 1rem; }
    .head h1 { margin: 0; font-size: 2.1rem; }
    .meta { color: var(--ink-soft); margin: .4rem 0 1.6rem; }
    .layout { display: grid; grid-template-columns: 1.7fr 1fr; gap: 2rem; align-items: start; }
    .items { padding: .6rem 1.4rem; }
    .item { display: grid; grid-template-columns: 72px 1fr auto; gap: 1.1rem; align-items: center; padding: 1rem 0; border-bottom: 1px solid var(--line); }
    .item:last-child { border-bottom: none; }
    .item img { width: 72px; height: 90px; object-fit: cover; border-radius: 10px; }
    .item-info { display: flex; flex-direction: column; gap: .2rem; }
    .variant { display: block; color: var(--ink-soft); font-size: .88rem; }
    .item-name { font-family: var(--font-display); font-size: 1.08rem; font-weight: 600; }
    .item-meta { color: var(--ink-soft); font-size: .9rem; }
    .summary { padding: 1.5rem; }
    .summary h2 { margin-top: 0; font-size: 1.35rem; }
    .summary h3 { font-size: .95rem; margin: 1rem 0 .3rem; }
    .summary p { color: var(--ink-soft); margin: 0; font-size: .94rem; }
    .row { display: flex; justify-content: space-between; padding: .4rem 0; }
    .row.total { border-top: 1px solid var(--line); margin-top: .5rem; padding-top: .8rem; font-size: 1.08rem; }
    .summary hr { border: none; border-top: 1px solid var(--line); margin: 1rem 0 0; }
    .pay-again { display: flex; flex-direction: column; gap: .6rem; margin-top: .8rem; }
    .pay-again label { font-weight: 600; font-size: .9rem; }
    .pay-error { color: var(--danger) !important; }
    @media (max-width: 900px) { .layout { grid-template-columns: 1fr; } }
  `,
})
export class OrderDetails implements OnInit {
  readonly paymentMethodLabel = paymentMethodLabel;
  private route = inject(ActivatedRoute);
  private orderService = inject(OrderService);
  order = signal<Order | null>(null);
  loading = signal(true);
  backLink = signal('/orders');
  backLabel = signal('Back to my orders');
  isAdmin = signal(false);
  phoneNumber = '';
  paying = signal(false);
  payError = signal('');

  ngOnInit(): void {
    if (this.route.snapshot.data['admin']) {
      this.isAdmin.set(true);
      this.backLink.set('/admin/orders');
      this.backLabel.set('Back to admin orders');
    }
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.orderService.getOrder(id).subscribe({
      next: (order) => {
        this.order.set(order);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  payWithPaymob(): void {
    const order = this.order();
    if (!order || !this.phoneNumber.trim()) return;
    this.paying.set(true);
    this.payError.set('');
    this.orderService.createPaymobCheckout(order.id, this.phoneNumber.trim()).subscribe({
      next: (updated) => {
        if (updated.paymobCheckoutUrl) {
          window.location.href = updated.paymobCheckoutUrl;
        } else {
          this.paying.set(false);
          this.payError.set('Paymob checkout could not be started. Please try again.');
        }
      },
      error: () => {
        this.paying.set(false);
        this.payError.set('Paymob checkout could not be started. Please try again.');
      },
    });
  }
}
