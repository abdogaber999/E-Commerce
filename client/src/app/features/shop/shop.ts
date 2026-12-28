import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Brand, Product, ProductParams, ProductSort, ProductType } from '../../core/models';
import { ProductService } from '../../core/services/product.service';
import { ProductCard } from '../../shared/product-card';

@Component({
  selector: 'app-shop',
  imports: [FormsModule, ProductCard],
  template: `
    <div class="container">
      <div class="page-head">
        <span class="eyebrow">Catalog</span>
        <h1>Shop</h1>
        <p>{{ totalCount() }} products{{ search() ? ' matching "' + search() + '"' : '' }}</p>
      </div>

      <div class="layout">
        <aside class="filters card">
          <h3>Category</h3>
          <button type="button" [class.selected]="!typeId()" (click)="selectType(undefined)">All categories</button>
          @for (type of types(); track type.id) {
            <button type="button" [class.selected]="typeId() === type.id" (click)="selectType(type.id)">{{ type.name }}</button>
          }
          <h3>Brand</h3>
          <button type="button" [class.selected]="!brandId()" (click)="selectBrand(undefined)">All brands</button>
          @for (brand of brands(); track brand.id) {
            <button type="button" [class.selected]="brandId() === brand.id" (click)="selectBrand(brand.id)">{{ brand.name }}</button>
          }
        </aside>

        <section>
          <div class="toolbar">
            <input class="input search-input" type="search" placeholder="Search products..."
                   [ngModel]="search()" (ngModelChange)="onSearch($event)" />
            <select class="input sort-input" [ngModel]="sort()" (ngModelChange)="onSort($event)">
              <option value="">Featured</option>
              <option value="PriceAsc">Price: low to high</option>
              <option value="PriceDesc">Price: high to low</option>
              <option value="NameAsc">Name: A to Z</option>
              <option value="NameDesc">Name: Z to A</option>
            </select>
          </div>

          @if (loading()) {
            <div class="spinner"></div>
          } @else if (products().length === 0) {
            <div class="empty-state">
              <h2>No products found</h2>
              <p>Try a different search or clear the filters.</p>
              <button type="button" class="btn btn-outline" (click)="clearFilters()">Clear filters</button>
            </div>
          } @else {
            <div class="product-grid">
              @for (product of products(); track product.id) {
                <app-product-card [product]="product" />
              }
            </div>
            <nav class="pagination">
              <button type="button" class="btn btn-outline btn-sm" [disabled]="pageIndex() === 1" (click)="goToPage(pageIndex() - 1)">&larr; Previous</button>
              @for (page of pages(); track page) {
                <button type="button" class="page-btn" [class.current]="page === pageIndex()" (click)="goToPage(page)">{{ page }}</button>
              }
              <button type="button" class="btn btn-outline btn-sm" [disabled]="pageIndex() === totalPages()" (click)="goToPage(pageIndex() + 1)">Next &rarr;</button>
            </nav>
          }
        </section>
      </div>
    </div>
  `,
  styles: `
    .layout { display: grid; grid-template-columns: 230px 1fr; gap: 2rem; align-items: start; padding-bottom: 2rem; }
    .filters { padding: 1.3rem; position: sticky; top: 96px; }
    .filters h3 { font-size: 1rem; margin: 1.1rem 0 .6rem; }
    .filters h3:first-child { margin-top: 0; }
    .filters button { display: block; width: 100%; text-align: left; background: none; border: none; padding: .42rem .6rem; border-radius: 8px; font-size: .93rem; color: var(--ink-soft); }
    .filters button:hover { background: #f4eee1; color: var(--ink); }
    .filters button.selected { background: var(--ink); color: #fff; font-weight: 600; }
    .toolbar { display: flex; gap: .8rem; margin-bottom: 1.4rem; }
    .search-input { flex: 1; }
    .sort-input { width: 210px; }
    .product-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 1.4rem; }
    .pagination { display: flex; align-items: center; justify-content: center; gap: .5rem; margin-top: 2.2rem; flex-wrap: wrap; }
    .page-btn { width: 38px; height: 38px; border-radius: 999px; border: 1px solid var(--line); background: #fff; font-weight: 600; }
    .page-btn.current { background: var(--accent); border-color: var(--accent); color: #fff; }
    @media (max-width: 820px) { .layout { grid-template-columns: 1fr; } .filters { position: static; } }
  `,
})
export class Shop implements OnInit {
  private productService = inject(ProductService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  products = signal<Product[]>([]);
  brands = signal<Brand[]>([]);
  types = signal<ProductType[]>([]);
  totalCount = signal(0);
  pageIndex = signal(1);
  brandId = signal<number | undefined>(undefined);
  typeId = signal<number | undefined>(undefined);
  search = signal('');
  sort = signal<ProductSort>('');
  loading = signal(true);
  private pageSize = 9;
  private searchTimer?: ReturnType<typeof setTimeout>;

  totalPages = () => Math.max(1, Math.ceil(this.totalCount() / this.pageSize));
  pages = () => Array.from({ length: this.totalPages() }, (_, i) => i + 1);

  ngOnInit(): void {
    this.productService.getBrands().subscribe({ next: (b) => this.brands.set(b) });
    this.productService.getTypes().subscribe({ next: (t) => this.types.set(t) });
    this.route.queryParamMap.subscribe((params) => {
      this.brandId.set(params.get('brandId') ? Number(params.get('brandId')) : undefined);
      this.typeId.set(params.get('typeId') ? Number(params.get('typeId')) : undefined);
      this.search.set(params.get('search') ?? '');
      this.pageIndex.set(1);
      this.loadProducts();
    });
  }

  loadProducts(): void {
    this.loading.set(true);
    const params: ProductParams = {
      brandId: this.brandId(),
      typeId: this.typeId(),
      search: this.search() || undefined,
      sort: this.sort(),
      pageIndex: this.pageIndex(),
      pageSize: this.pageSize,
    };
    this.productService.getProducts(params).subscribe({
      next: (res) => {
        this.products.set(res.data);
        this.totalCount.set(res.count);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  selectBrand(id?: number): void {
    this.brandId.set(id);
    this.pageIndex.set(1);
    this.loadProducts();
  }

  selectType(id?: number): void {
    this.typeId.set(id);
    this.pageIndex.set(1);
    this.loadProducts();
  }

  onSearch(term: string): void {
    this.search.set(term);
    clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => {
      this.pageIndex.set(1);
      this.loadProducts();
    }, 350);
  }

  onSort(sort: ProductSort): void {
    this.sort.set(sort);
    this.pageIndex.set(1);
    this.loadProducts();
  }

  goToPage(page: number): void {
    this.pageIndex.set(page);
    this.loadProducts();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  clearFilters(): void {
    this.router.navigate(['/shop']);
  }
}
