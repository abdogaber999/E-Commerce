import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { catchError, map, Observable, of, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Basket, BasketItem, Product, ProductVariant } from '../models';

@Injectable({ providedIn: 'root' })
export class BasketService {
  private http = inject(HttpClient);
  private baseUrl = environment.apiUrl;

  basket = signal<Basket | null>(null);
  itemCount = computed(() => this.basket()?.items.reduce((sum, i) => sum + i.quantity, 0) ?? 0);
  subtotal = computed(
    () => this.basket()?.items.reduce((sum, i) => sum + i.price * i.quantity, 0) ?? 0,
  );

  private get basketId(): string {
    let id = localStorage.getItem('basket_id');
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem('basket_id', id);
    }
    return id;
  }

  loadBasket(): Observable<Basket | null> {
    const id = localStorage.getItem('basket_id');
    if (!id) return of(null);
    return this.http.get<Basket>(this.baseUrl + 'Baskets', { params: { id } }).pipe(
      tap((basket) => this.basket.set(basket)),
      catchError(() => {
        this.basket.set(null);
        return of(null);
      }),
    );
  }

  addItem(product: Product, quantity = 1, variant?: ProductVariant): Observable<Basket> {
    const basket = this.basket() ?? { id: this.basketId, items: [] };
    // The same product in a different size or color is its own line.
    const existing = basket.items.find(
      (i) => i.id === product.id && (i.variantId ?? null) === (variant?.id ?? null),
    );
    if (existing) {
      existing.quantity += quantity;
    } else {
      basket.items.push({
        id: product.id,
        productName: product.name,
        pictureUrl: product.pictureUrl,
        price: product.price,
        quantity,
        variantId: variant?.id ?? null,
        size: variant?.size ?? null,
        color: variant?.color ?? null,
      });
    }
    return this.updateBasket(basket);
  }

  setQuantity(item: BasketItem, quantity: number): Observable<Basket> {
    const basket = this.basket()!;
    if (quantity <= 0) {
      basket.items = basket.items.filter((i) => !this.sameLine(i, item));
    } else {
      item.quantity = quantity;
    }
    return this.updateBasket(basket);
  }

  removeItem(item: BasketItem): Observable<Basket> {
    const basket = this.basket()!;
    basket.items = basket.items.filter((i) => !this.sameLine(i, item));
    return this.updateBasket(basket);
  }

  private sameLine(a: BasketItem, b: BasketItem): boolean {
    return a.id === b.id && (a.variantId ?? null) === (b.variantId ?? null);
  }

  private updateBasket(basket: Basket): Observable<Basket> {
    return this.http.post<Basket>(this.baseUrl + 'Baskets', basket).pipe(
      tap((updated) => this.basket.set(updated)),
    );
  }

  clearBasket(): void {
    const id = localStorage.getItem('basket_id');
    if (id) {
      this.http.delete(this.baseUrl + 'Baskets/' + id).subscribe({ error: () => undefined });
    }
    localStorage.removeItem('basket_id');
    this.basket.set(null);
  }

  /** The API already clears the basket when an order is created. */
  forgetBasket(): void {
    localStorage.removeItem('basket_id');
    this.basket.set(null);
  }
}
