import { DecimalPipe } from '@angular/common';
import { Component, computed, ElementRef, inject, OnInit, signal, viewChild } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { loadStripe, Stripe, StripeCardElement } from '@stripe/stripe-js';
import { environment } from '../../../environments/environment';
import { DeliveryMethod, PaymentMethod } from '../../core/models';
import { BasketService } from '../../core/services/basket.service';
import { OrderService } from '../../core/services/order.service';
import { apiErrorMessage, ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-checkout',
  imports: [ReactiveFormsModule, RouterLink, DecimalPipe],
  template: `
    <div class="container">
      <div class="page-head">
        <span class="eyebrow">Almost done</span>
        <h1>Checkout</h1>
      </div>

      @if (!basket.basket() || basket.basket()!.items.length === 0) {
        <div class="empty-state">
          <h2>Your basket is empty</h2>
          <p>Add some products before checking out.</p>
          <a routerLink="/shop" class="btn btn-accent">Start shopping</a>
        </div>
      } @else {
        <form [formGroup]="form" (ngSubmit)="placeOrder()">
          <div class="layout">
            <div class="steps">
              <section class="card step">
                <h2>1. Shipping address</h2>
                <div class="grid-2">
                  <div class="field">
                    <label for="firstName">First name</label>
                    <input id="firstName" class="input" formControlName="firstName" autocomplete="given-name" />
                  </div>
                  <div class="field">
                    <label for="lastName">Last name</label>
                    <input id="lastName" class="input" formControlName="lastName" autocomplete="family-name" />
                  </div>
                </div>
                <div class="field">
                  <label for="street">Street address</label>
                  <input id="street" class="input" formControlName="street" autocomplete="street-address" />
                </div>
                <div class="field">
                  <label for="phoneNumber">Phone number</label>
                  <input id="phoneNumber" class="input" formControlName="phoneNumber"
                         placeholder="01xxxxxxxxx" autocomplete="tel" />
                  <div class="hint">Needed for delivery updates and card payments.</div>
                </div>
                <div class="grid-2">
                  <div class="field">
                    <label for="city">City</label>
                    <input id="city" class="input" formControlName="city" autocomplete="address-level2" />
                  </div>
                  <div class="field">
                    <label for="country">Country</label>
                    <input id="country" class="input" formControlName="country" autocomplete="country-name" />
                  </div>
                </div>
              </section>

              <section class="card step">
                <h2>2. Delivery method</h2>
                @for (method of deliveryMethods(); track method.id) {
                  <label class="option" [class.selected]="selectedDeliveryId() === method.id">
                    <input type="radio" name="delivery" [value]="method.id"
                           [checked]="selectedDeliveryId() === method.id"
                           (change)="selectedDeliveryId.set(method.id)" />
                    <span class="option-main">
                      <strong>{{ method.shortName }}</strong>
                      <small>{{ method.description }} &middot; {{ method.deliveryTime }}</small>
                    </span>
                    <strong>EGP {{ method.cost | number: '1.0-0' }}</strong>
                  </label>
                }
              </section>

              <section class="card step">
                <h2>3. Payment</h2>
                <label class="option" [class.selected]="paymentMethod() === 'CashOnDelivery'">
                  <input type="radio" name="payment" value="CashOnDelivery"
                         [checked]="paymentMethod() === 'CashOnDelivery'"
                         (change)="selectPayment('CashOnDelivery')" />
                  <span class="option-main">
                    <strong>Cash on delivery</strong>
                    <small>Pay in cash when your order arrives.</small>
                  </span>
                </label>
                <label class="option" [class.selected]="paymentMethod() === 'Paymob'">
                  <input type="radio" name="payment" value="Paymob"
                         [checked]="paymentMethod() === 'Paymob'"
                         (change)="selectPayment('Paymob')" />
                  <span class="option-main">
                    <strong>Card (Paymob)</strong>
                    <small>Pay by Visa or Mastercard on Paymob's secure page (test mode).</small>
                  </span>
                </label>
                @if (paymentMethod() === 'Paymob') {
                  <div class="notice">
                    You will be redirected to Paymob to complete the payment.
                    Test card: 4111 1111 1111 1111, expiry 01/39, CVV 123.
                  </div>
                }
                <label class="option" [class.selected]="paymentMethod() === 'Card'"
                       [class.disabled]="!stripeConfigured">
                  <input type="radio" name="payment" value="Card"
                         [checked]="paymentMethod() === 'Card'"
                         [disabled]="!stripeConfigured"
                         (change)="selectPayment('Card')" />
                  <span class="option-main">
                    <strong>Card (Stripe)</strong>
                    <small>{{ stripeConfigured
                      ? 'Pay securely with Stripe (test mode).'
                      : 'Stripe is not configured for this store yet.' }}</small>
                  </span>
                </label>

                @if (paymentMethod() === 'Card') {
                  @if (stripeConfigured) {
                    <div class="field card-field">
                      <label>Card details</label>
                      <div #cardElement class="card-element"></div>
                      <div class="hint">Test card: 4242 4242 4242 4242, any future date and CVC.</div>
                      @if (cardError()) { <div class="field-error">{{ cardError() }}</div> }
                    </div>
                  }
                }
              </section>
            </div>

            <aside class="summary card">
              <h2>Order summary</h2>
              @for (item of basket.basket()!.items; track item.id + '-' + (item.variantId ?? 0)) {
                <div class="row item-row">
                  <span>{{ item.productName }}@if (item.size || item.color) { <small>({{ item.size }}@if (item.size && item.color) {, }{{ item.color }})</small> } <small>&times; {{ item.quantity }}</small></span>
                  <span>EGP {{ item.price * item.quantity | number: '1.0-0' }}</span>
                </div>
              }
              <hr />
              <div class="row"><span>Subtotal</span><span>EGP {{ basket.subtotal() | number: '1.0-0' }}</span></div>
              <div class="row"><span>Delivery</span><span>EGP {{ deliveryCost() | number: '1.0-0' }}</span></div>
              <div class="row total"><span>Total</span><strong>EGP {{ total() | number: '1.0-0' }}</strong></div>
              @if (error()) { <div class="form-error">{{ error() }}</div> }
              <button type="submit" class="btn btn-accent place-order" [disabled]="form.invalid || submitting() || !selectedDeliveryId()">
                {{ submitting() ? 'Placing order...' : 'Place order' }}
              </button>
              <a routerLink="/basket" class="back">Back to basket</a>
            </aside>
          </div>
        </form>
      }
    </div>
  `,
  styles: `
    .layout { display: grid; grid-template-columns: 1.7fr 1fr; gap: 2rem; align-items: start; }
    .step { padding: 1.5rem 1.7rem; margin-bottom: 1.4rem; }
    .step h2 { margin: 0 0 1.1rem; font-size: 1.35rem; }
    .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; }
    .option { display: flex; align-items: center; gap: .9rem; border: 1px solid var(--line); border-radius: 12px; padding: .9rem 1.1rem; margin-bottom: .7rem; cursor: pointer; }
    .option.selected { border-color: var(--accent); background: #fdf6ec; }
    .option.disabled { opacity: .55; cursor: not-allowed; }
    .option-main { flex: 1; display: flex; flex-direction: column; }
    .option-main small { color: var(--ink-soft); }
    .card-field { margin-top: 1rem; }
    .card-element { border: 1px solid var(--line); border-radius: 10px; padding: .85rem .9rem; background: #fff; }
    .hint { color: var(--ink-soft); font-size: .82rem; margin-top: .4rem; }
    .notice { background: #fdf0d5; color: #6b5510; padding: .85rem 1rem; border-radius: 10px; font-size: .92rem; margin-top: 1rem; }
    .summary { padding: 1.5rem; position: sticky; top: 96px; }
    .summary h2 { margin-top: 0; font-size: 1.4rem; }
    .row { display: flex; justify-content: space-between; gap: 1rem; padding: .4rem 0; }
    .item-row small { color: var(--ink-soft); }
    .summary hr { border: none; border-top: 1px solid var(--line); margin: .7rem 0; }
    .row.total { font-size: 1.1rem; border-top: 1px solid var(--line); margin-top: .5rem; padding-top: .8rem; }
    .place-order { width: 100%; margin-top: 1.1rem; }
    .back { display: block; text-align: center; margin-top: .9rem; font-weight: 600; color: var(--accent); }
    .form-error { background: #fbe7e5; color: var(--danger); padding: .7rem .9rem; border-radius: 10px; margin-top: 1rem; font-size: .92rem; }
    @media (max-width: 900px) { .layout { grid-template-columns: 1fr; } .grid-2 { grid-template-columns: 1fr; } }
  `,
})
export class Checkout implements OnInit {
  basket = inject(BasketService);
  private fb = inject(FormBuilder);
  private orderService = inject(OrderService);
  private router = inject(Router);
  private toast = inject(ToastService);

  form = this.fb.nonNullable.group({
    firstName: ['', Validators.required],
    lastName: ['', Validators.required],
    street: ['', Validators.required],
    city: ['', Validators.required],
    country: ['Egypt', Validators.required],
    phoneNumber: ['', Validators.required],
  });

  deliveryMethods = signal<DeliveryMethod[]>([]);
  selectedDeliveryId = signal<number | null>(null);
  paymentMethod = signal<PaymentMethod>('CashOnDelivery');
  submitting = signal(false);
  error = signal('');
  cardError = signal('');
  stripeConfigured = !!environment.stripePublishableKey;

  deliveryCost = computed(
    () => this.deliveryMethods().find((m) => m.id === this.selectedDeliveryId())?.cost ?? 0,
  );
  total = computed(() => this.basket.subtotal() + this.deliveryCost());

  private cardElementRef = viewChild<ElementRef<HTMLDivElement>>('cardElement');
  private stripe: Stripe | null = null;
  private card: StripeCardElement | null = null;

  ngOnInit(): void {
    this.orderService.getDeliveryMethods().subscribe({
      next: (methods) => {
        this.deliveryMethods.set(methods);
        if (methods.length) this.selectedDeliveryId.set(methods[0].id);
      },
      error: (err) => this.error.set(apiErrorMessage(err, 'Could not load delivery methods.')),
    });
  }

  async selectPayment(method: PaymentMethod): Promise<void> {
    this.paymentMethod.set(method);
    if (method !== 'Card' || !this.stripeConfigured || this.card) return;
    this.stripe = await loadStripe(environment.stripePublishableKey);
    if (!this.stripe) {
      this.cardError.set('Stripe could not be loaded.');
      return;
    }
    // Wait for the card container to render.
    setTimeout(() => {
      const container = this.cardElementRef()?.nativeElement;
      if (!container || !this.stripe) return;
      this.card = this.stripe.elements().create('card', {
        style: { base: { fontSize: '16px', fontFamily: 'Inter, sans-serif' } },
      });
      this.card.mount(container);
      this.card.on('change', (event) => this.cardError.set(event.error?.message ?? ''));
    });
  }

  async placeOrder(): Promise<void> {
    const basket = this.basket.basket();
    const deliveryMethodId = this.selectedDeliveryId();
    if (!basket || !deliveryMethodId || this.form.invalid) return;

    this.submitting.set(true);
    this.error.set('');

    try {
      if (this.paymentMethod() === 'Card') {
        if (!this.stripeConfigured || !this.stripe || !this.card) {
          this.error.set('Card payments are not configured. Choose cash on delivery to complete your order.');
          this.submitting.set(false);
          return;
        }
        const updatedBasket = await this.orderService
          .createPaymentIntent(basket.id, deliveryMethodId)
          .toPromise();
        if (!updatedBasket?.clientSecret) throw new Error('No client secret returned.');
        // A previous attempt may already have paid this basket; confirming
        // a succeeded intent again only returns a processing error.
        const existing = await this.stripe.retrievePaymentIntent(updatedBasket.clientSecret);
        if (existing.paymentIntent?.status !== 'succeeded') {
          const result = await this.stripe.confirmCardPayment(updatedBasket.clientSecret, {
            payment_method: { card: this.card },
          });
          if (result.error) {
            this.error.set(result.error.message ?? 'Card payment failed.');
            this.submitting.set(false);
            return;
          }
        }
      }

      const { phoneNumber, ...shippingAddress } = this.form.getRawValue();
      const order = await this.orderService
        .createOrder({
          basketId: basket.id,
          deliveryMethodId,
          shippingAddress,
          paymentMethod: this.paymentMethod(),
          phoneNumber,
        })
        .toPromise();
      this.basket.forgetBasket();
      if (this.paymentMethod() === 'Paymob') {
        if (!order?.paymobCheckoutUrl) {
          this.error.set(
            'Your order was placed but Paymob checkout could not be started. ' +
              'Open the order from My orders to pay.',
          );
          this.submitting.set(false);
          return;
        }
        window.location.href = order.paymobCheckoutUrl;
        return;
      }
      this.toast.success('Your order has been placed.');
      this.router.navigate(['/checkout/success'], { queryParams: { orderId: order!.id } });
    } catch (err) {
      this.submitting.set(false);
      this.error.set(apiErrorMessage(err, 'Could not place the order. Please try again.'));
    }
  }
}

