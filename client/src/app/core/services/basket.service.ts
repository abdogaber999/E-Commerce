import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { catchError, map, Observable, of, tap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Basket, BasketItem, Product } from '../models';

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

  addItem(product: Product, quantity = 1): Observable<Basket> {
    const basket = this.basket() ?? { id: this.basketId, items: [] };
    const existing = basket.items.find((i) => i.id === product.id);
    const inBasket = existing?.quantity ?? 0;

    if (product.stockQuantity <= 0) {
      return throwError(() => new Error(`${product.name} is out of stock.`));
    }
    if (inBasket >= product.stockQuantity) {
      return throwError(
        () => new Error(`Only ${product.stockQuantity} left of ${product.name}, and they are all in your basket.`),
      );
    }
    quantity = Math.min(quantity, product.stockQuantity - inBasket);

    if (existing) {
      existing.quantity += quantity;
    } else {
      basket.items.push({
        id: product.id,
        productName: product.name,
        pictureUrl: product.pictureUrl,
        price: product.price,
        quantity,
      });
    }
    return this.updateBasket(basket);
  }

  setQuantity(item: BasketItem, quantity: number, stockQuantity?: number): Observable<Basket> {
    const basket = this.basket()!;
    if (stockQuantity !== undefined && quantity > stockQuantity) {
      return throwError(
        () => new Error(`Only ${stockQuantity} left of ${item.productName}.`),
      );
    }
    if (quantity <= 0) {
      basket.items = basket.items.filter((i) => i.id !== item.id);
    } else {
      item.quantity = quantity;
    }
    return this.updateBasket(basket);
  }

  removeItem(item: BasketItem): Observable<Basket> {
    const basket = this.basket()!;
    basket.items = basket.items.filter((i) => i.id !== item.id);
    return this.updateBasket(basket);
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
