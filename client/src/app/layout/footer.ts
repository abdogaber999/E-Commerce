import { Component, inject } from '@angular/core';
import { AccountService } from '../core/services/account.service';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-footer',
  imports: [RouterLink],
  template: `
    <footer class="site-footer">
      <div class="container cols">
        <div>
          <div class="logo">Maison<span>.</span></div>
          <p>Everyday fashion from the brands you love, delivered across Egypt with cash on delivery or secure card payment.</p>
        </div>
        <div>
          <h4>Shop</h4>
          <a routerLink="/shop">All products</a>
          <a routerLink="/basket">Your basket</a>
          <a routerLink="/orders">My orders</a>
        </div>
        <div>
          <h4>Account</h4>
          @if (account.currentUser()) {
            <a routerLink="/orders">My orders</a>
            @if (account.canOpenAdmin()) {
              <a routerLink="/admin">Admin area</a>
            }
          } @else {
            <a routerLink="/login">Log in</a>
            <a routerLink="/register">Create account</a>
          }
        </div>
        <div>
          <h4>Delivery</h4>
          <p>Standard 2-4 days &middot; Express next day<br />Other governorates 3-5 days</p>
        </div>
      </div>
      <div class="container bottom">Maison — built with ASP.NET Core and Angular.</div>
    </footer>
  `,
  styles: `
    .site-footer { margin-top: 4.5rem; background: var(--ink); color: #e9e1d2; }
    .cols { display: grid; grid-template-columns: 2fr 1fr 1fr 1.4fr; gap: 2rem; padding: 3rem 0 2rem; }
    .logo { font-family: var(--font-display); font-size: 1.6rem; font-weight: 700; color: #fff; }
    .logo span { color: var(--gold); }
    h4 { color: #fff; font-size: .8rem; text-transform: uppercase; letter-spacing: .14em; margin: 0 0 .8rem; }
    a { display: block; padding: .22rem 0; }
    a:hover { color: var(--gold); }
    p { color: #cbbfa9; font-size: .92rem; }
    .bottom { border-top: 1px solid #37302a; padding: 1.1rem 0; font-size: .85rem; color: #a99c86; }
    @media (max-width: 820px) { .cols { grid-template-columns: 1fr 1fr; } }
  `,
})
export class Footer {
  account = inject(AccountService);
}
