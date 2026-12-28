import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Basket, CreateOrder, DeliveryMethod, Order, OrderStatus } from '../models';

@Injectable({ providedIn: 'root' })
export class OrderService {
  private http = inject(HttpClient);
  private baseUrl = environment.apiUrl;

  getDeliveryMethods(): Observable<DeliveryMethod[]> {
    return this.http.get<DeliveryMethod[]>(this.baseUrl + 'Orders/DeliveryMethods');
  }

  createOrder(order: CreateOrder): Observable<Order> {
    return this.http.post<Order>(this.baseUrl + 'Orders', order);
  }

  getMyOrders(): Observable<Order[]> {
    return this.http.get<Order[]>(this.baseUrl + 'Orders');
  }

  getOrder(id: number): Observable<Order> {
    return this.http.get<Order>(this.baseUrl + 'Orders/' + id);
  }

  createPaymobCheckout(orderId: number, phoneNumber: string): Observable<Order> {
    return this.http.post<Order>(this.baseUrl + 'Payments/paymob/' + orderId, { phoneNumber });
  }

  createPaymentIntent(basketId: string, deliveryMethodId: number): Observable<Basket> {
    return this.http.post<Basket>(this.baseUrl + 'Payments/' + basketId, null, {
      params: { deliveryMethodId },
    });
  }

  getAllOrders(): Observable<Order[]> {
    return this.http.get<Order[]>(this.baseUrl + 'Admin/Orders');
  }

  updateOrderStatus(id: number, status: OrderStatus): Observable<Order> {
    return this.http.patch<Order>(this.baseUrl + 'Admin/Orders/' + id + '/Status', { status });
  }
}
