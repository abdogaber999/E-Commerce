import { DecimalPipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Product, ProductVariant } from '../../core/models';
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

            @if (colors().length) {
              <div class="option-group">
                <span class="option-label">Color: <strong>{{ selectedColor() }}</strong></span>
                <div class="options">
                  @for (color of colors(); track color) {
                    <button type="button" class="swatch" [class.selected]="selectedColor() === color"
                            [class.sold-out]="!colorAvailable(color)" [disabled]="!colorAvailable(color)"
                            (click)="selectColor(color)" [attr.aria-label]="'Color ' + color">
                      <span class="dot" [style.background]="colorHex(color)"></span>{{ color }}
                      @if (!colorAvailable(color)) { <small>Sold out</small> }
                    </button>
                  }
                </div>
              </div>
            }

            @if (sizes().length) {
              <div class="option-group">
                <span class="option-label">Size: <strong>{{ selectedSize() }}</strong></span>
                <div class="options">
                  @for (size of sizes(); track size) {
                    <button type="button" class="size-btn" [class.selected]="selectedSize() === size"
                            [class.sold-out]="!sizeAvailable(size)" [disabled]="!sizeAvailable(size)"
                            (click)="selectSize(size)">
                      {{ size }}
                      @if (!sizeAvailable(size)) { <small>Sold out</small> }
                    </button>
                  }
                </div>
              </div>
            }

            @if (selectedVariant(); as variant) {
              @if (variant.stockQuantity <= 0) {
                <p class="stock-note sold-out-note">This option is sold out.</p>
              } @else if (variant.stockQuantity <= 3) {
                <p class="stock-note low-note">Only {{ variant.stockQuantity }} left in this {{ variant.size ? 'size' : 'color' }} — order soon.</p>
              } @else {
                <p class="stock-note">In stock and ready to ship.</p>
              }
            }

            <div class="buy-row">
              <div class="qty">
                <button type="button" (click)="changeQty(-1)" aria-label="Decrease quantity">-</button>
                <span>{{ quantity() }}</span>
                <button type="button" (click)="changeQty(1)" aria-label="Increase quantity"
                        [disabled]="quantity() >= (selectedVariant()?.stockQuantity ?? 0)">+</button>
              </div>
              <button type="button" class="btn btn-accent" [disabled]="!canBuy()" (click)="addToBasket()">
                {{ canBuy() ? 'Add to basket' : 'Sold out' }}
              </button>
              <button type="button" class="btn btn-outline" [disabled]="!canBuy()" (click)="buyNow()">Buy now</button>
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
    .option-group { margin-bottom: 1.1rem; }
    .option-label { display: block; margin-bottom: .5rem; color: var(--ink-soft); }
    .options { display: flex; flex-wrap: wrap; gap: .55rem; }
    .swatch, .size-btn { display: inline-flex; align-items: center; gap: .45rem; padding: .5rem .9rem; border: 1px solid var(--line); border-radius: 999px; background: #fff; font-weight: 600; cursor: pointer; }
    .swatch.selected, .size-btn.selected { border-color: var(--accent); box-shadow: 0 0 0 2px var(--accent) inset; }
    .swatch .dot { width: 16px; height: 16px; border-radius: 50%; border: 1px solid var(--line); }
    .sold-out { opacity: .45; text-decoration: line-through; cursor: not-allowed; }
    .sold-out small { text-decoration: none; font-size: .68rem; text-transform: uppercase; letter-spacing: .05em; }
    .stock-note { font-weight: 600; margin: 0 0 1.1rem; color: var(--ink-soft); }
    .low-note { color: #c2410c; }
    .sold-out-note { color: #b91c1c; }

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
  selectedSize = signal<string | null>(null);
  selectedColor = signal<string | null>(null);

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      const id = Number(params.get('id'));
      this.loading.set(true);
      this.quantity.set(1);
      this.productService.getProduct(id).subscribe({
        next: (product) => {
          this.product.set(product);
          this.preselectVariant(product);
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

  colors(): string[] {
    return [...new Set((this.product()?.variants ?? []).map((v) => v.color).filter(Boolean))] as string[];
  }

  sizes(): string[] {
    return [...new Set((this.product()?.variants ?? []).map((v) => v.size).filter(Boolean))] as string[];
  }

  selectedVariant(): ProductVariant | undefined {
    return this.product()?.variants?.find(
      (v) => (v.size ?? null) === this.selectedSize() && (v.color ?? null) === this.selectedColor(),
    );
  }

  colorAvailable(color: string): boolean {
    return (this.product()?.variants ?? []).some(
      (v) => v.color === color && v.stockQuantity > 0 &&
        (!this.selectedSize() || v.size === this.selectedSize() || !v.size),
    );
  }

  sizeAvailable(size: string): boolean {
    return (this.product()?.variants ?? []).some(
      (v) => v.size === size && v.stockQuantity > 0 &&
        (!this.selectedColor() || v.color === this.selectedColor() || !v.color),
    );
  }

  selectColor(color: string): void {
    this.selectedColor.set(color);
    // If the current size sold out in this color, move to an available one.
    if (this.selectedSize() && !this.sizeAvailable(this.selectedSize()!)) {
      this.selectedSize.set(this.sizes().find((size) => this.sizeAvailable(size)) ?? null);
    }
    this.quantity.set(1);
  }

  selectSize(size: string): void {
    this.selectedSize.set(size);
    this.quantity.set(1);
  }

  canBuy(): boolean {
    const variant = this.selectedVariant();
    return !!variant && variant.stockQuantity > 0;
  }

  colorHex(color: string): string {
    const map: Record<string, string> = {
      White: '#ffffff', Black: '#1c1917', Red: '#b91c1c', Blue: '#1d4ed8',
      Green: '#15803d', Camel: '#c19a6b', Brown: '#78350f', Beige: '#e7dcc8',
      Grey: '#9ca3af', Navy: '#1e3a5f', Pink: '#f9a8d4', Olive: '#6b7c3f',
      Burgundy: '#7f1d3a',
    };
    return map[color] ?? '#d6d3d1';
  }

  private preselectVariant(product: Product): void {
    const available = product.variants?.find((v) => v.stockQuantity > 0) ?? product.variants?.[0];
    this.selectedSize.set(available?.size ?? null);
    this.selectedColor.set(available?.color ?? null);
  }

  changeQty(delta: number): void {
    const max = Math.max(1, this.selectedVariant()?.stockQuantity ?? 1);
    this.quantity.update((q) => Math.min(max, Math.max(1, q + delta)));
  }

  addToBasket(): void {
    const product = this.product();
    if (!product) return;
    this.basket.addItem(product, this.quantity(), this.selectedVariant()).subscribe({
      next: () => this.toast.success(`${product.name} added to your basket.`),
      error: (err: Error) => this.toast.error(err.message || 'Could not add the item. Is the API running?'),
    });
  }

  buyNow(): void {
    const product = this.product();
    if (!product) return;
    this.basket.addItem(product, this.quantity(), this.selectedVariant()).subscribe({
      next: () => this.router.navigateByUrl('/basket'),
      error: (err: Error) => this.toast.error(err.message || 'Could not add the item. Is the API running?'),
    });
  }
}
