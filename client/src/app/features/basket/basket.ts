import { DecimalPipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BasketItem } from '../../core/models';
import { BasketService } from '../../core/services/basket.service';
import { ProductService } from '../../core/services/product.service';
import { StockBadge } from '../../shared/stock-badge';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-basket',
  imports: [RouterLink, DecimalPipe, StockBadge],
  template: `
    <div class="container">
      <div class="page-head">
        <span class="eyebrow">Your selection</span>
        <h1>Basket</h1>
      </div>

      @if (!basket.basket() || basket.basket()!.items.length === 0) {
        <div class="empty-state">
          <h2>Your basket is empty</h2>
          <p>Browse the collection and add something you like.</p>
          <a routerLink="/shop" class="btn btn-accent">Start shopping</a>
        </div>
      } @else {
        <div class="layout">
          <div class="items card">
            @for (item of basket.basket()!.items; track item.id + '-' + (item.variantId ?? 0)) {
              <div class="item">
                <a [routerLink]="['/shop', item.id]"><img [src]="item.pictureUrl" [alt]="item.productName" /></a>
                <div class="item-info">
                  <a [routerLink]="['/shop', item.id]" class="item-name">{{ item.productName }}</a>
                  @if (item.size || item.color) {
                    <span class="variant">{{ item.size }}@if (item.size && item.color) { &middot; }{{ item.color }}</span>
                  }
                  <span class="item-price">EGP {{ item.price | number: '1.0-0' }} each</span>
                  @if (stockOf(item) !== undefined) {
                    <app-stock-badge [stock]="stockOf(item)!" />
                  }
                  <button type="button" class="remove" (click)="remove(item)">Remove</button>
                </div>
                <div class="qty">
                  <button type="button" (click)="changeQty(item, -1)" aria-label="Decrease quantity">-</button>
                  <span>{{ item.quantity }}</span>
                  <button type="button" (click)="changeQty(item, 1)" aria-label="Increase quantity"
                          [disabled]="stockOf(item) !== undefined && item.quantity >= stockOf(item)!">+</button>
                </div>
                <div class="line-total">EGP {{ item.price * item.quantity | number: '1.0-0' }}</div>
              </div>
            }
          </div>

          <aside class="summary card">
            <h2>Order summary</h2>
            <div class="row"><span>Subtotal</span><strong>EGP {{ basket.subtotal() | number: '1.0-0' }}</strong></div>
            <div class="row muted"><span>Delivery</span><span>Calculated at checkout</span></div>
            <a routerLink="/checkout" class="btn btn-accent checkout-btn">Proceed to checkout</a>
            <a routerLink="/shop" class="continue">Continue shopping</a>
          </aside>
        </div>
      }
    </div>
  `,
  styles: `
    .layout { display: grid; grid-template-columns: 1.8fr 1fr; gap: 2rem; align-items: start; }
    .items { padding: .6rem 1.4rem; }
    .item { display: grid; grid-template-columns: 84px 1fr auto 110px; gap: 1.2rem; align-items: center; padding: 1.1rem 0; border-bottom: 1px solid var(--line); }
    .item:last-child { border-bottom: none; }
    .item img { width: 84px; height: 104px; object-fit: cover; border-radius: 10px; }
    .item-info { display: flex; flex-direction: column; gap: .25rem; }
    .variant { display: block; color: var(--ink-soft); font-size: .88rem; }
    .item-name { font-family: var(--font-display); font-size: 1.1rem; font-weight: 600; }
    .item-price { color: var(--ink-soft); font-size: .9rem; }
    .remove { align-self: flex-start; background: none; border: none; padding: 0; color: var(--danger); font-size: .88rem; font-weight: 600; }
    .qty { display: inline-flex; align-items: center; border: 1px solid var(--line); border-radius: 999px; }
    .qty button { width: 34px; height: 38px; border: none; background: none; font-size: 1.05rem; }
    .qty span { min-width: 24px; text-align: center; font-weight: 700; }
    .qty button[disabled] { opacity: .4; cursor: not-allowed; }
    .line-total { text-align: right; font-weight: 700; }
    .summary { padding: 1.5rem; position: sticky; top: 96px; }
    .summary h2 { margin-top: 0; font-size: 1.4rem; }
    .row { display: flex; justify-content: space-between; padding: .45rem 0; }
    .row.muted { color: var(--ink-soft); font-size: .92rem; }
    .checkout-btn { width: 100%; margin-top: 1rem; }
    .continue { display: block; text-align: center; margin-top: .9rem; font-weight: 600; color: var(--accent); }
    @media (max-width: 900px) { .layout { grid-template-columns: 1fr; } .item { grid-template-columns: 64px 1fr auto; } .line-total { display: none; } }
  `,
})
export class BasketPage implements OnInit {
  basket = inject(BasketService);
  private toast = inject(ToastService);
  private productService = inject(ProductService);
  private stock = signal<Record<string, number>>({});

  ngOnInit(): void {
    // Basket items do not carry stock, so read the live counts. Stock is
    // per variant: two sizes of one product have separate limits.
    for (const item of this.basket.basket()?.items ?? []) {
      this.productService.getProduct(item.id).subscribe({
        next: (product) => {
          const variant = product.variants?.find((v) => v.id === item.variantId);
          this.stock.update((map) => ({
            ...map,
            [this.stockKey(item)]: variant?.stockQuantity ?? product.stockQuantity,
          }));
        },
        error: () => undefined,
      });
    }
  }

  private stockKey(item: BasketItem): string {
    return `${item.id}-${item.variantId ?? 0}`;
  }

  stockOf(item: BasketItem): number | undefined {
    return this.stock()[this.stockKey(item)];
  }

  changeQty(item: BasketItem, delta: number): void {
    this.basket.setQuantity(item, item.quantity + delta, this.stockOf(item)).subscribe({
      error: (err: Error) => this.toast.error(err.message || 'Could not update the basket.'),
    });
  }

  remove(item: BasketItem): void {
    this.basket.removeItem(item).subscribe({
      next: () => this.toast.success(`${item.productName} removed.`),
      error: () => this.toast.error('Could not update the basket.'),
    });
  }
}
