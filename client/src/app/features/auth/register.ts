import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AccountService } from '../../core/services/account.service';
import { apiErrorMessage, ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-register',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="container narrow">
      <div class="page-head">
        <span class="eyebrow">Join Maison</span>
        <h1>Create account</h1>
        <p>Register to check out faster and track your orders.</p>
      </div>

      <form class="card form-card" [formGroup]="form" (ngSubmit)="submit()">
        <div class="field">
          <label for="displayName">Full name</label>
          <input id="displayName" class="input" formControlName="displayName" autocomplete="name"
                 [class.invalid]="form.controls.displayName.touched && form.controls.displayName.invalid" />
          @if (form.controls.displayName.touched && form.controls.displayName.invalid) {
            <div class="field-error">Your name is required.</div>
          }
        </div>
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
          <input id="password" class="input" type="password" formControlName="password" autocomplete="new-password"
                 [class.invalid]="form.controls.password.touched && form.controls.password.invalid" />
          <div class="hint">At least 6 characters with upper and lower case letters, a digit, and a symbol.</div>
          @if (form.controls.password.touched && form.controls.password.invalid) {
            <div class="field-error">Password does not meet the requirements above.</div>
          }
        </div>
        @if (error()) { <div class="form-error">{{ error() }}</div> }
        <button type="submit" class="btn btn-accent submit" [disabled]="form.invalid || submitting()">
          {{ submitting() ? 'Creating account...' : 'Create account' }}
        </button>
        <p class="switch">Already have an account? <a routerLink="/login">Log in</a></p>
      </form>
    </div>
  `,
  styles: `
    .narrow { max-width: 520px; }
    .form-card { padding: 1.8rem; }
    .submit { width: 100%; }
    .switch { text-align: center; color: var(--ink-soft); margin: 1rem 0 0; }
    .switch a { color: var(--accent); font-weight: 600; }
    .hint { color: var(--ink-soft); font-size: .82rem; margin-top: .35rem; }
    .form-error { background: #fbe7e5; color: var(--danger); padding: .7rem .9rem; border-radius: 10px; margin-bottom: 1rem; font-size: .92rem; }
  `,
})
export class Register {
  private fb = inject(FormBuilder);
  private account = inject(AccountService);
  private router = inject(Router);
  private toast = inject(ToastService);

  form = this.fb.nonNullable.group({
    displayName: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    password: [
      '',
      [
        Validators.required,
        Validators.minLength(6),
        Validators.pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^a-zA-Z\d]).+$/),
      ],
    ],
  });
  submitting = signal(false);
  error = signal('');

  submit(): void {
    if (this.form.invalid) return;
    this.submitting.set(true);
    this.error.set('');
    const { displayName, email, password } = this.form.getRawValue();
    this.account.register(displayName, email, password).subscribe({
      next: (user) => {
        this.toast.success(`Welcome to Maison, ${user.displayName}.`);
        this.router.navigateByUrl('/');
      },
      error: (err) => {
        this.submitting.set(false);
        this.error.set(apiErrorMessage(err, 'Registration failed. Please try again.'));
      },
    });
  }
}
