import { Component, inject, OnInit } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { BasketService } from './core/services/basket.service';
import { ToastService } from './core/services/toast.service';
import { Footer } from './layout/footer';
import { Header } from './layout/header';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Header, Footer],
  template: `
    <app-header />
    <main><router-outlet /></main>
    <app-footer />
    <div class="toasts">
      @for (toast of toastService.toasts(); track toast.id) {
        <div class="toast" [class.error]="toast.kind === 'error'" (click)="toastService.dismiss(toast.id)">
          {{ toast.message }}
        </div>
      }
    </div>
  `,
  styles: `
    main { min-height: 60vh; }
    .toasts { position: fixed; bottom: 1.2rem; right: 1.2rem; z-index: 100; display: flex; flex-direction: column; gap: .6rem; }
    .toast { background: var(--ink); color: #fff; padding: .8rem 1.1rem; border-radius: 12px; box-shadow: var(--shadow); font-size: .92rem; max-width: 340px; cursor: pointer; }
    .toast.error { background: var(--danger); }
  `,
})
export class App implements OnInit {
  toastService = inject(ToastService);
  private basket = inject(BasketService);

  ngOnInit(): void {
    this.basket.loadBasket().subscribe();
  }
}
