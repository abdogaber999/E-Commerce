import { DecimalPipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Product } from '../../core/models';
import { BasketService } from '../../core/services/basket.service';
import { ProductService } from '../../core/services/product.service';
import { ToastService } from '../../core/services/toast.service';
import { ProductCard } from '../../shared/product-card';
import { StockBadge } from '../../shared/stock-badge';

@Component({
  selector: 'app-product-details',
  imports: [RouterLink, DecimalPipe, ProductCard, StockBadge],
  template: `
    <div class="container">
      @if (loading()) {
        <div class="spinner"></div>
      } @else if (!product()) {
        <div class="empty-state">
          <h2>Product not found</h2>
          <p>This product may have been removed from the catalog.</p>
          <a routerLink="/shop" class="btn">Back to shop</a>
        </div>
      } @else {
        <a routerLink="/shop" class="back">&larr; Back to shop</a>
        <div class="layout">
          <div class="photo card"><img [src]="product()!.pictureUrl" [alt]="product()!.name" /></div>
          <div class="info">
            <span class="eyebrow">{{ product()!.productBrand }} &middot; {{ product()!.productType }}</span>
            <h1>{{ product()!.name }}</h1>
            <div class="price-row">
              <span class="price">EGP {{ product()!.price | number: '1.0-0' }}</span>
              @if (product()!.oldPrice) {
                <span class="old-price">EGP {{ product()!.oldPrice | number: '1.0-0' }}</span>
                <span class="offer-badge">Save {{ product()!.discountPercentage }}%</span>
              }
            </div>
            <p class="description">{{ product()!.description }}</p>
            <div class="stock-line"><app-stock-badge [stock]="product()!.stockQuantity" /></div>
            <div class="buy-row">
              <div class="qty">
                <button type="button" (click)="changeQty(-1)" aria-label="Decrease quantity">-</button>
                <span>{{ quantity() }}</span>
                <button type="button" (click)="changeQty(1)" aria-label="Increase quantity"
                        [disabled]="quantity() >= product()!.stockQuantity">+</button>
              </div>
              <button type="button" class="btn btn-accent" [disabled]="product()!.stockQuantity <= 0"
                      (click)="addToBasket()">
                {{ product()!.stockQuantity <= 0 ? 'Out of stock' : 'Add to basket' }}
              </button>
              <button type="button" class="btn btn-outline" [disabled]="product()!.stockQuantity <= 0"
                      (click)="buyNow()">Buy now</button>
            </div>
            <ul class="perks">
              <li>Cash on delivery available</li>
              <li>Standard delivery in 2-4 days, express next day</li>
              <li>Free returns within 14 days</li>
            </ul>
          </div>
        </div>

        @if (related().length) {
          <section class="related">
            <h2>You may also like</h2>
            <div class="product-grid">
              @for (item of related(); track item.id) {
                <app-product-card [product]="item" />
              }
            </div>
          </section>
        }
      }
    </div>
  `,
  styles: `
    .back { display: inline-block; margin: 1.6rem 0 1rem; font-weight: 600; color: var(--accent); }
    .layout { display: grid; grid-template-columns: 1fr 1fr; gap: 3rem; align-items: start; }
    .photo { overflow: hidden; }
    .photo img { width: 100%; aspect-ratio: 4/5; object-fit: cover; }
    .info h1 { font-size: 2.4rem; margin: .4rem 0 .6rem; }
    .price { font-size: 1.5rem; font-weight: 700; color: var(--accent); }
    .price-row { display: flex; align-items: center; gap: .7rem; flex-wrap: wrap; }
    .old-price { color: var(--ink-soft); text-decoration: line-through; font-size: 1.1rem; }
    .offer-badge { background: var(--accent); color: #fff; padding: .25rem .7rem; border-radius: 999px; font-size: .78rem; font-weight: 800; }
    .description { color: var(--ink-soft); font-size: 1.02rem; margin: 1.1rem 0 1.6rem; }
    .stock-line { margin: -.6rem 0 1.2rem; font-size: 1rem; }
    .buy-row { display: flex; gap: .8rem; align-items: center; flex-wrap: wrap; }
    .btn[disabled], .qty button[disabled] { opacity: .45; cursor: not-allowed; }
    .qty { display: inline-flex; align-items: center; border: 1px solid var(--line); border-radius: 999px; background: #fff; }
    .qty button { width: 40px; height: 44px; border: none; background: none; font-size: 1.15rem; }
    .qty span { min-width: 28px; text-align: center; font-weight: 700; }
    .perks { margin: 1.8rem 0 0; padding: 1.2rem 1.4rem; background: #f4eee1; border-radius: var(--radius); color: var(--ink-soft); font-size: .93rem; }
    .perks li { margin: .3rem 0; }
    .related { margin-top: 3.5rem; }
    .related h2 { font-size: 1.8rem; }
    .product-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 1.4rem; }
    @media (max-width: 820px) { .layout { grid-template-columns: 1fr; } }
  `,
})
export class ProductDetails implements OnInit {
  private productService = inject(ProductService);
  private basket = inject(BasketService);
  private toast = inject(ToastService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  product = signal<Product | null>(null);
  related = signal<Product[]>([]);
  quantity = signal(1);
  loading = signal(true);

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      const id = Number(params.get('id'));
      this.loading.set(true);
      this.quantity.set(1);
      this.productService.getProduct(id).subscribe({
        next: (product) => {
          this.product.set(product);
          this.loading.set(false);
          this.loadRelated(product);
        },
        error: () => {
          this.product.set(null);
          this.loading.set(false);
        },
      });
    });
  }

  private loadRelated(product: Product): void {
    this.productService.getProducts({ pageIndex: 1, pageSize: 8, search: undefined }).subscribe({
      next: (res) =>
        this.related.set(
          res.data.filter((p) => p.id !== product.id && p.productType === product.productType).slice(0, 4),
        ),
    });
  }

  changeQty(delta: number): void {
    const stock = this.product()?.stockQuantity ?? 1;
    this.quantity.update((q) => Math.min(Math.max(stock, 1), Math.max(1, q + delta)));
  }

  addToBasket(): void {
    const product = this.product();
    if (!product) return;
    this.basket.addItem(product, this.quantity()).subscribe({
      next: () => this.toast.success(`${product.name} added to your basket.`),
      error: (err: Error) => this.toast.error(err.message || 'Could not add the item. Is the API running?'),
    });
  }

  buyNow(): void {
    const product = this.product();
    if (!product) return;
    this.basket.addItem(product, this.quantity()).subscribe({
      next: () => this.router.navigateByUrl('/basket'),
      error: (err: Error) => this.toast.error(err.message || 'Could not add the item. Is the API running?'),
    });
  }
}
