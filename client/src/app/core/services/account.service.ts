import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { map, Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { User } from '../models';

@Injectable({ providedIn: 'root' })
export class AccountService {
  private http = inject(HttpClient);
  private baseUrl = environment.apiUrl;

  currentUser = signal<User | null>(this.readStoredUser());
  roles = computed(() => this.readRoles(this.currentUser()?.token));
  isAdmin = computed(() => this.roles().includes('Admin'));
  isDemoAdmin = computed(() => this.roles().includes('DemoAdmin'));
  canOpenAdmin = computed(() => this.isAdmin() || this.isDemoAdmin());

  login(email: string, password: string): Observable<User> {
    return this.http
      .post<User>(this.baseUrl + 'Account/Login', { email, password })
      .pipe(tap((user) => this.storeUser(user)));
  }

  register(displayName: string, email: string, password: string): Observable<User> {
    return this.http
      .post<User>(this.baseUrl + 'Account/Register', { displayName, email, password })
      .pipe(tap((user) => this.storeUser(user)));
  }

  logout(): void {
    localStorage.removeItem('user');
    this.currentUser.set(null);
  }

  private storeUser(user: User): void {
    localStorage.setItem('user', JSON.stringify(user));
    this.currentUser.set(user);
  }

  private readStoredUser(): User | null {
    try {
      const raw = localStorage.getItem('user');
      if (!raw) return null;
      const user = JSON.parse(raw) as User;
      return this.isTokenExpired(user.token) ? null : user;
    } catch {
      return null;
    }
  }

  private decodeToken(token?: string): Record<string, unknown> | null {
    if (!token) return null;
    try {
      const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      return JSON.parse(atob(payload)) as Record<string, unknown>;
    } catch {
      return null;
    }
  }

  private isTokenExpired(token: string): boolean {
    const payload = this.decodeToken(token);
    const exp = payload?.['exp'];
    return typeof exp !== 'number' || exp * 1000 <= Date.now();
  }

  private readRoles(token?: string): string[] {
    const payload = this.decodeToken(token);
    if (!payload) return [];
    // ClaimTypes.Role is serialized under its full claim URI.
    const roleClaim =
      payload['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'] ?? payload['role'];
    if (Array.isArray(roleClaim)) return roleClaim as string[];
    return roleClaim ? [roleClaim as string] : [];
  }
}
