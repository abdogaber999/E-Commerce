import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AccountService } from '../core/services/account.service';
import { BasketService } from '../core/services/basket.service';
import { ToastService } from '../core/services/toast.service';

@Component({
  selector: 'app-header',
  imports: [RouterLink, RouterLinkActive, FormsModule],
  template: `
    <div class="announce">Free returns within 14 days &middot; Cash on delivery available across Egypt</div>
    <header class="site-header">
      <div class="container bar">
        <a routerLink="/" class="logo">Maison<span>.</span></a>
        <nav class="main-nav">
          <a routerLink="/" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }">Home</a>
          <a routerLink="/shop" routerLinkActive="active">Shop</a>
          @if (account.canOpenAdmin()) {
            <a routerLink="/admin" routerLinkActive="active">Admin</a>
          }
        </nav>
        <form class="search" (ngSubmit)="search()">
          <input type="search" placeholder="Search products..." [(ngModel)]="searchTerm" name="search" />
        </form>
        <div class="actions">
          @if (account.currentUser(); as user) {
            <div class="user-menu">
              <button type="button" class="user-btn" (click)="menuOpen.set(!menuOpen())">
                {{ user.displayName }} <span class="caret">&#9662;</span>
              </button>
              @if (menuOpen()) {
                <div class="dropdown card">
                  <a routerLink="/orders" (click)="menuOpen.set(false)">My orders</a>
                  @if (account.canOpenAdmin()) {
                    <a routerLink="/admin" (click)="menuOpen.set(false)">Admin area</a>
                  }
                  <button type="button" (click)="logout()">Log out</button>
                </div>
              }
            </div>
          } @else {
            <a routerLink="/login" class="login-link">Log in</a>
            <a routerLink="/register" class="btn btn-sm">Register</a>
          }
          <a routerLink="/basket" class="basket-link" aria-label="Basket">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
              <path d="M6 7h15l-1.5 9h-12z" /><path d="M6 7L5 3H2" /><circle cx="9" cy="20" r="1.6" /><circle cx="18" cy="20" r="1.6" />
            </svg>
            @if (basket.itemCount() > 0) {
              <span class="count">{{ basket.itemCount() }}</span>
            }
          </a>
        </div>
      </div>
    </header>
  `,
  styles: `
    .announce { background: var(--ink); color: #f3ead9; text-align: center; font-size: .78rem; letter-spacing: .06em; padding: .45rem 1rem; }
    .site-header { position: sticky; top: 0; z-index: 50; background: rgba(250,247,242,.94); backdrop-filter: blur(8px); border-bottom: 1px solid var(--line); }
    .bar { display: flex; align-items: center; gap: 1.6rem; padding: .85rem 0; }
    .logo { font-family: var(--font-display); font-size: 1.7rem; font-weight: 700; letter-spacing: .02em; }
    .logo span { color: var(--accent); }
    .main-nav { display: flex; gap: 1.3rem; font-weight: 600; font-size: .94rem; }
    .main-nav a { padding: .25rem 0; border-bottom: 2px solid transparent; }
    .main-nav a.active, .main-nav a:hover { color: var(--accent); border-bottom-color: var(--accent); }
    .search { flex: 1; max-width: 340px; margin-left: auto; }
    .search input { width: 100%; padding: .55rem .95rem; border: 1px solid var(--line); border-radius: 999px; background: #fff; font-size: .9rem; }
    .search input:focus { outline: 2px solid var(--gold); border-color: transparent; }
    .actions { display: flex; align-items: center; gap: 1.1rem; }
    .login-link { font-weight: 600; font-size: .94rem; }
    .login-link:hover { color: var(--accent); }
    .basket-link { position: relative; display: inline-flex; }
    .count { position: absolute; top: -8px; right: -10px; background: var(--accent); color: #fff; font-size: .68rem; font-weight: 700; min-width: 18px; height: 18px; border-radius: 999px; display: grid; place-items: center; padding: 0 4px; }
    .user-menu { position: relative; }
    .user-btn { background: none; border: none; font-weight: 600; font-size: .94rem; }
    .dropdown { position: absolute; right: 0; top: calc(100% + 10px); min-width: 180px; padding: .5rem; display: flex; flex-direction: column; }
    .dropdown a, .dropdown button { text-align: left; padding: .55rem .7rem; border-radius: 8px; background: none; border: none; font-size: .92rem; }
    .dropdown a:hover, .dropdown button:hover { background: #f4eee1; }
    @media (max-width: 820px) { .search { display: none; } .main-nav { gap: .9rem; } .bar { gap: 1rem; } }
  `,
})
export class Header {
  account = inject(AccountService);
  basket = inject(BasketService);
  private router = inject(Router);
  private toast = inject(ToastService);
  searchTerm = '';
  menuOpen = signal(false);

  search(): void {
    this.router.navigate(['/shop'], { queryParams: { search: this.searchTerm.trim() || null } });
  }

  logout(): void {
    this.account.logout();
    this.menuOpen.set(false);
    this.toast.success('You have been logged out.');
    this.router.navigateByUrl('/');
  }
}
