import { Component, computed, input } from '@angular/core';

export const LOW_STOCK_THRESHOLD = 10;

@Component({
  selector: 'app-stock-badge',
  template: `
    @if (stock() <= 0) {
      <span class="stock out">Out of stock</span>
    } @else if (stock() <= threshold) {
      <span class="stock low">Only {{ stock() }} left</span>
    } @else {
      <span class="stock in">In stock</span>
    }
  `,
  styles: `
    .stock {
      display: inline-flex; align-items: center; gap: .35rem;
      font-size: .78rem; font-weight: 700; letter-spacing: .02em;
    }
    .stock::before {
      content: ''; width: 7px; height: 7px; border-radius: 50%; background: currentColor;
    }
    .stock.in { color: var(--success); font-weight: 600; }
    .stock.low {
      color: #fff; background: linear-gradient(135deg, #d35400, #b3261e);
      padding: .18rem .6rem; border-radius: 999px;
      box-shadow: 0 2px 8px rgba(179, 38, 30, .35);
    }
    .stock.out { color: var(--danger); }
  `,
})
export class StockBadge {
  stock = input.required<number>();
  threshold = LOW_STOCK_THRESHOLD;
  isLow = computed(() => this.stock() > 0 && this.stock() <= this.threshold);
}
