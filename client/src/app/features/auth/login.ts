import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AccountService } from '../../core/services/account.service';
import { apiErrorMessage, ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="container narrow">
      <div class="page-head">
        <span class="eyebrow">Welcome back</span>
        <h1>Log in</h1>
        <p>Log in to check out and see your orders.</p>
      </div>

      <form class="card form-card" [formGroup]="form" (ngSubmit)="submit()">
        <div class="field">
          <label for="email">Email</label>
          <input id="email" class="input" type="email" formControlName="email" autocomplete="email"
                 [class.invalid]="form.controls.email.touched && form.controls.email.invalid" />
          @if (form.controls.email.touched && form.controls.email.invalid) {
            <div class="field-error">Enter a valid email address.</div>
          }
        </div>
        <div class="field">
          <label for="password">Password</label>
          <input id="password" class="input" type="password" formControlName="password" autocomplete="current-password"
                 [class.invalid]="form.controls.password.touched && form.controls.password.invalid" />
          @if (form.controls.password.touched && form.controls.password.invalid) {
            <div class="field-error">Password is required.</div>
          }
        </div>
        @if (error()) { <div class="form-error">{{ error() }}</div> }
        <button type="submit" class="btn btn-accent submit" [disabled]="form.invalid || submitting()">
          {{ submitting() ? 'Logging in...' : 'Log in' }}
        </button>
        <p class="switch">New here? <a routerLink="/register">Create an account</a></p>
      </form>

      <div class="card demo-box">
        <h2>Trying the store?</h2>
        <p>Use one of the seeded demo accounts — click to fill the form:</p>
        <button type="button" class="demo-account" (click)="fillDemo('demo@ecommerce.local', 'Demo@12345')">
          <span><strong>Demo customer</strong><small>demo@ecommerce.local / Demo@12345</small></span>
          <span class="badge badge-paid">Customer</span>
        </button>
        <button type="button" class="demo-account" (click)="fillDemo('admin@ecommerce.local', 'Admin@12345')">
          <span><strong>Demo admin</strong><small>admin@ecommerce.local / Admin@12345</small></span>
          <span class="badge badge-shipped">View-only admin</span>
        </button>
      </div>
    </div>
  `,
  styles: `
    .narrow { max-width: 520px; }
    .form-card { padding: 1.8rem; }
    .submit { width: 100%; }
    .switch { text-align: center; color: var(--ink-soft); margin: 1rem 0 0; }
    .switch a { color: var(--accent); font-weight: 600; }
    .form-error { background: #fbe7e5; color: var(--danger); padding: .7rem .9rem; border-radius: 10px; margin-bottom: 1rem; font-size: .92rem; }
    .demo-box { padding: 1.5rem 1.8rem; margin-top: 1.4rem; background: #f7f1e3; }
    .demo-box h2 { margin: 0 0 .3rem; font-size: 1.3rem; }
    .demo-box p { color: var(--ink-soft); margin: 0 0 1rem; font-size: .93rem; }
    .demo-account { width: 100%; display: flex; justify-content: space-between; align-items: center; gap: 1rem; text-align: left; background: #fff; border: 1px solid var(--line); border-radius: 12px; padding: .85rem 1rem; margin-bottom: .7rem; }
    .demo-account:hover { border-color: var(--gold); }
    .demo-account small { display: block; color: var(--ink-soft); }
  `,
})
export class Login {
  private fb = inject(FormBuilder);
  private account = inject(AccountService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private toast = inject(ToastService);

  form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });
  submitting = signal(false);
  error = signal('');

  fillDemo(email: string, password: string): void {
    this.form.setValue({ email, password });
    this.error.set('');
  }

  submit(): void {
    if (this.form.invalid) return;
    this.submitting.set(true);
    this.error.set('');
    const { email, password } = this.form.getRawValue();
    this.account.login(email, password).subscribe({
      next: (user) => {
        this.toast.success(`Welcome back, ${user.displayName}.`);
        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl') ?? '/';
        this.router.navigateByUrl(returnUrl);
      },
      error: (err) => {
        this.submitting.set(false);
        this.error.set(apiErrorMessage(err, 'Login failed. Check your email and password.'));
      },
    });
  }
}
