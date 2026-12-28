import { DecimalPipe } from '@angular/common';
import { Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Product } from '../core/models';
import { BasketService } from '../core/services/basket.service';
import { ToastService } from '../core/services/toast.service';
import { StockBadge } from './stock-badge';

@Component({
  selector: 'app-product-card',
  imports: [RouterLink, DecimalPipe, StockBadge],
  template: `
    <article class="product-card card">
      <a [routerLink]="['/shop', product().id]" class="thumb">
        <img [src]="product().pictureUrl" [alt]="product().name" loading="lazy" />
        <span class="type-tag">{{ product().productType }}</span>
        @if (product().discountPercentage) {
          <span class="offer-badge">-{{ product().discountPercentage }}%</span>
        }
      </a>
      <div class="body">
        <span class="brand">{{ product().productBrand }}</span>
        <a [routerLink]="['/shop', product().id]" class="name">{{ product().name }}</a>
        <app-stock-badge [stock]="product().stockQuantity" />
        <div class="row">
          <span class="prices">
            <span class="price">EGP {{ product().price | number: '1.0-0' }}</span>
            @if (product().oldPrice) {
              <span class="old-price">EGP {{ product().oldPrice | number: '1.0-0' }}</span>
            }
          </span>
          @if (product().stockQuantity <= 0) {
            <button type="button" class="btn btn-sm" disabled>Sold out</button>
          } @else if (hasOptions()) {
            <a [routerLink]="['/shop', product().id]" class="btn btn-sm">Choose options</a>
          } @else {
            <button type="button" class="btn btn-sm" (click)="addToBasket()">Add to basket</button>
          }
        </div>
      </div>
    </article>
  `,
  styles: `
    .product-card { overflow: hidden; display: flex; flex-direction: column; transition: transform .2s, box-shadow .2s; }
    .product-card:hover { transform: translateY(-4px); }
    .thumb { position: relative; aspect-ratio: 4 / 5; overflow: hidden; background: #efe9dd; }
    .thumb img { width: 100%; height: 100%; object-fit: cover; transition: transform .4s; }
    .product-card:hover .thumb img { transform: scale(1.05); }
    .type-tag { position: absolute; top: .7rem; left: .7rem; background: rgba(250,247,242,.92); padding: .15rem .6rem; border-radius: 999px; font-size: .7rem; font-weight: 600; letter-spacing: .04em; }
    .body { padding: 1rem 1.1rem 1.15rem; display: flex; flex-direction: column; gap: .25rem; flex: 1; }
    .brand { font-size: .72rem; text-transform: uppercase; letter-spacing: .14em; color: var(--accent); font-weight: 700; }
    .name { font-family: var(--font-display); font-size: 1.08rem; font-weight: 600; }
    .name:hover { color: var(--accent); }
    .row { margin-top: auto; padding-top: .7rem; display: flex; align-items: center; justify-content: space-between; gap: .6rem; }
    .price { font-weight: 700; }
    .btn[disabled] { opacity: .45; cursor: not-allowed; }
    .prices { display: flex; align-items: baseline; gap: .45rem; flex-wrap: wrap; }
    .old-price { color: var(--ink-soft); text-decoration: line-through; font-size: .85rem; }
    .offer-badge { position: absolute; top: .7rem; right: .7rem; background: var(--accent); color: #fff; padding: .2rem .6rem; border-radius: 999px; font-size: .72rem; font-weight: 800; letter-spacing: .03em; box-shadow: var(--shadow); }
  `,
})
export class ProductCard {
  product = input.required<Product>();
  private basket = inject(BasketService);
  private toast = inject(ToastService);

  hasOptions(): boolean {
    return this.product().variants?.some((v) => v.size || v.color) ?? false;
  }

  addToBasket(): void {
    this.basket.addItem(this.product(), 1, this.product().variants?.find((v) => v.stockQuantity > 0) ?? this.product().variants?.[0]).subscribe({
      next: () => this.toast.success(`${this.product().name} added to your basket.`),
      error: (err: Error) => this.toast.error(err.message || 'Could not add the item. Is the API running?'),
    });
  }
}
