import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AccountService } from '../../core/services/account.service';

@Component({
  selector: 'app-admin-shell',
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  template: `
    <div class="container">
      <div class="page-head">
        <span class="eyebrow">Store management</span>
        <h1>Admin</h1>
        @if (account.isDemoAdmin() && !account.isAdmin()) {
          <p class="notice">You are signed in with the view-only demo admin account. You can browse everything here, but changes require a real Admin account.</p>
        }
      </div>
      <nav class="tabs">
        <a routerLink="/admin" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }">Dashboard</a>
        <a routerLink="/admin/orders" routerLinkActive="active">Orders</a>
        <a routerLink="/admin/products" routerLinkActive="active">Products</a>
      </nav>
      <router-outlet />
    </div>
  `,
  styles: `
    .notice { background: #fdf0d5; color: #6b5510; padding: .8rem 1rem; border-radius: 10px; max-width: 720px; }
    .tabs { display: flex; gap: .6rem; margin-bottom: 1.6rem; flex-wrap: wrap; }
    .tabs a { padding: .55rem 1.2rem; border: 1px solid var(--line); border-radius: 999px; background: #fff; font-weight: 600; font-size: .93rem; }
    .tabs a.active { background: var(--ink); color: #fff; border-color: var(--ink); }
  `,
})
export class AdminShell {
  account = inject(AccountService);
}
