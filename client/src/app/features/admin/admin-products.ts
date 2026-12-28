import { DecimalPipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Product } from '../../core/models';
import { ProductService } from '../../core/services/product.service';
import { StockBadge } from '../../shared/stock-badge';

@Component({
  selector: 'app-admin-products',
  imports: [RouterLink, FormsModule, DecimalPipe, StockBadge],
  template: `
    <div class="toolbar">
      <input class="input search-input" type="search" placeholder="Search products..."
             [ngModel]="search()" (ngModelChange)="onSearch($event)" />
      <span class="count">{{ totalCount() }} products</span>
    </div>

    @if (loading()) {
      <div class="spinner"></div>
    } @else if (products().length === 0) {
      <div class="empty-state"><h2>No products found</h2></div>
    } @else {
      <div class="card table-wrap">
        <table class="table">
          <thead><tr><th></th><th>Product</th><th>Brand</th><th>Category</th><th>Price</th><th>Stock</th><th>Options</th><th></th></tr></thead>
          <tbody>
            @for (product of products(); track product.id) {
              <tr>
                <td><img [src]="product.pictureUrl" [alt]="product.name" /></td>
                <td><strong>{{ product.name }}</strong></td>
                <td>{{ product.productBrand }}</td>
                <td>{{ product.productType }}</td>
                <td>EGP {{ product.price | number: '1.0-0' }}</td>
                <td>
                  <span class="stock-count" [class.low]="product.stockQuantity <= 10">{{ product.stockQuantity }}</span>
                  <app-stock-badge [stock]="product.stockQuantity" />
                </td>
                <td>{{ product.variants?.length ?? 0 }}</td>
                <td><a [routerLink]="['/shop', product.id]" class="view">View in store</a></td>
              </tr>
            }
          </tbody>
        </table>
      </div>
      <nav class="pagination">
        <button type="button" class="btn btn-outline btn-sm" [disabled]="pageIndex() === 1" (click)="goToPage(pageIndex() - 1)">&larr; Previous</button>
        <span>Page {{ pageIndex() }} of {{ totalPages() }}</span>
        <button type="button" class="btn btn-outline btn-sm" [disabled]="pageIndex() === totalPages()" (click)="goToPage(pageIndex() + 1)">Next &rarr;</button>
      </nav>
    }
  `,
  styles: `
    .toolbar { display: flex; align-items: center; gap: 1rem; margin-bottom: 1.2rem; }
    .search-input { max-width: 360px; }
    .count { color: var(--ink-soft); font-size: .92rem; }
    .table-wrap { padding: .6rem 1.2rem; overflow-x: auto; }
    td img { width: 46px; height: 58px; object-fit: cover; border-radius: 8px; }
    .view { font-weight: 600; color: var(--accent); white-space: nowrap; }
    .stock-count { font-weight: 700; margin-right: .5rem; }
    .stock-count.low { color: var(--danger); }
    .pagination { display: flex; align-items: center; justify-content: center; gap: 1rem; margin-top: 1.6rem; }
  `,
})
export class AdminProducts implements OnInit {
  private productService = inject(ProductService);
  products = signal<Product[]>([]);
  totalCount = signal(0);
  pageIndex = signal(1);
  search = signal('');
  loading = signal(true);
  private pageSize = 10;
  private searchTimer?: ReturnType<typeof setTimeout>;

  totalPages = () => Math.max(1, Math.ceil(this.totalCount() / this.pageSize));

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.productService
      .getProducts({ pageIndex: this.pageIndex(), pageSize: this.pageSize, search: this.search() || undefined })
      .subscribe({
        next: (res) => {
          this.products.set(res.data);
          this.totalCount.set(res.count);
          this.loading.set(false);
        },
        error: () => this.loading.set(false),
      });
  }

  onSearch(term: string): void {
    this.search.set(term);
    clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => {
      this.pageIndex.set(1);
      this.load();
    }, 350);
  }

  goToPage(page: number): void {
    this.pageIndex.set(page);
    this.load();
  }
}
