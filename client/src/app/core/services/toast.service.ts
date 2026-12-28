import { Injectable, signal } from '@angular/core';

export interface Toast {
  id: number;
  message: string;
  kind: 'success' | 'error';
}

@Injectable({ providedIn: 'root' })
export class ToastService {
  toasts = signal<Toast[]>([]);
  private nextId = 1;

  success(message: string): void {
    this.show(message, 'success');
  }

  error(message: string): void {
    this.show(message, 'error');
  }

  dismiss(id: number): void {
    this.toasts.update((list) => list.filter((t) => t.id !== id));
  }

  private show(message: string, kind: Toast['kind']): void {
    const id = this.nextId++;
    this.toasts.update((list) => [...list, { id, message, kind }]);
    setTimeout(() => this.dismiss(id), 4000);
  }
}

/** Turns an API error response into a readable message. */
export function apiErrorMessage(error: unknown, fallback: string): string {
  const body = (error as { error?: unknown })?.error;
  if (Array.isArray(body)) {
    const descriptions = body
      .map((e) => (e as { description?: string })?.description)
      .filter(Boolean);
    if (descriptions.length) return descriptions.join(' ');
  }
  if (body && typeof body === 'object') {
    const detail = (body as { detail?: string; title?: string }).detail;
    if (detail) return detail;
    const errors = (body as { errors?: Record<string, string[]> }).errors;
    if (errors) return Object.values(errors).flat().join(' ');
  }
  if ((error as { status?: number })?.status === 0) {
    return 'Could not reach the API. Make sure it is running on https://localhost:7234.';
  }
  return fallback;
}
