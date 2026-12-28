import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Brand, Product, ProductType } from '../../core/models';
import { ProductService } from '../../core/services/product.service';
import { OffersSlider } from '../../shared/offers-slider';
import { ProductCard } from '../../shared/product-card';

@Component({
  selector: 'app-home',
  imports: [RouterLink, ProductCard, OffersSlider],
  template: `
    <section class="hero">
      <div class="container hero-inner">
        <div>
          <span class="eyebrow">New season collection</span>
          <h1>Dress like you<br />mean it.</h1>
          <p>From everyday essentials to statement pieces — shop 56 styles from 12 brands, with delivery across Egypt and cash on delivery.</p>
          <div class="hero-actions">
            <a routerLink="/shop" class="btn btn-accent">Shop the collection</a>
            <a routerLink="/shop" [queryParams]="{ typeId: activewearId() }" class="btn btn-outline">Activewear</a>
          </div>
        </div>
        <div class="hero-art">
          @if (heroProduct(); as hero) {
            <img [src]="hero.pictureUrl" [alt]="hero.name" />
          }
        </div>
      </div>
    </section>

    <div class="container">
      <app-offers-slider [offers]="offers()" />
    </div>

    <section class="container section">
      <div class="section-head">
        <div><span class="eyebrow">Browse</span><h2>Shop by category</h2></div>
        <a routerLink="/shop" class="view-all">View all products &rarr;</a>
      </div>
      <div class="category-grid">
        @for (type of types(); track type.id) {
          <a class="category card" routerLink="/shop" [queryParams]="{ typeId: type.id }">
            <span class="category-name">{{ type.name }}</span>
            <span class="category-link">Shop now &rarr;</span>
          </a>
        }
      </div>
    </section>

    <section class="container section">
      <div class="section-head">
        <div><span class="eyebrow">Handpicked</span><h2>Featured pieces</h2></div>
        <a routerLink="/shop" class="view-all">View all products &rarr;</a>
      </div>
      @if (loading()) {
        <div class="spinner"></div>
      } @else if (featured().length === 0) {
        <div class="empty-state"><h2>Products are on their way</h2><p>Start the API and refresh to see the catalog.</p></div>
      } @else {
        <div class="product-grid">
          @for (product of featured(); track product.id) {
            <app-product-card [product]="product" />
          }
        </div>
      }
    </section>

    <section class="brand-strip">
      <div class="container">
        <span class="eyebrow">Our brands</span>
        <div class="brands">
          @for (brand of brands(); track brand.id) {
            <a routerLink="/shop" [queryParams]="{ brandId: brand.id }">{{ brand.name }}</a>
          }
        </div>
      </div>
    </section>
  `,
  styles: `
    .hero { background: linear-gradient(120deg, #f3ead9, #faf7f2 60%); border-bottom: 1px solid var(--line); }
    .hero-inner { display: grid; grid-template-columns: 1.1fr .9fr; gap: 3rem; align-items: center; padding: 4rem 0; }
    .hero h1 { font-size: clamp(2.6rem, 5.5vw, 4.2rem); margin: .6rem 0 1rem; }
    .hero p { color: var(--ink-soft); font-size: 1.05rem; max-width: 30rem; }
    .hero-actions { display: flex; gap: .8rem; margin-top: 1.6rem; flex-wrap: wrap; }
    .hero-art { aspect-ratio: 4/5; max-height: 520px; border-radius: 22px; overflow: hidden; box-shadow: var(--shadow); background: #e9dfcd; }
    .hero-art img { width: 100%; height: 100%; object-fit: cover; }
    .section { padding: 3.2rem 0 .5rem; }
    .section-head { display: flex; justify-content: space-between; align-items: end; margin-bottom: 1.4rem; }
    .section-head h2 { font-size: 2rem; margin: .2rem 0 0; }
    .view-all { font-weight: 600; color: var(--accent); }
    .category-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 1rem; }
    .category { padding: 1.6rem 1.4rem; display: flex; flex-direction: column; gap: .5rem; transition: transform .2s; }
    .category:hover { transform: translateY(-3px); }
    .category-name { font-family: var(--font-display); font-size: 1.25rem; font-weight: 600; }
    .category-link { color: var(--accent); font-weight: 600; font-size: .88rem; }
    .product-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 1.4rem; }
    .brand-strip { margin-top: 3.5rem; padding: 2.4rem 0; border-top: 1px solid var(--line); text-align: center; }
    .brands { display: flex; flex-wrap: wrap; justify-content: center; gap: 1rem 2.4rem; margin-top: 1rem; font-family: var(--font-display); font-size: 1.25rem; font-weight: 600; color: var(--ink-soft); }
    .brands a:hover { color: var(--accent); }
    @media (max-width: 820px) { .hero-inner { grid-template-columns: 1fr; } .hero-art { max-height: 380px; } }
  `,
})
export class Home implements OnInit {
  private productService = inject(ProductService);
  featured = signal<Product[]>([]);
  offers = signal<Product[]>([]);
  heroProduct = signal<Product | null>(null);
  brands = signal<Brand[]>([]);
  types = signal<ProductType[]>([]);
  activewearId = signal<number | null>(null);
  loading = signal(true);

  ngOnInit(): void {
    this.productService.getProducts({ pageIndex: 1, pageSize: 8, sort: 'PriceDesc' }).subscribe({
      next: (res) => {
        this.featured.set(res.data);
        this.heroProduct.set(res.data[0] ?? null);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
    this.productService.getOffers(8).subscribe({ next: (o) => this.offers.set(o) });
    this.productService.getBrands().subscribe({ next: (b) => this.brands.set(b) });
    this.productService.getTypes().subscribe({
      next: (t) => {
        this.types.set(t);
        this.activewearId.set(t.find((x) => x.name === 'Activewear')?.id ?? null);
      },
    });
  }
}
