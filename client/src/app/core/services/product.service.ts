import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Brand, PaginatedResult, Product, ProductParams, ProductType } from '../models';

@Injectable({ providedIn: 'root' })
export class ProductService {
  private http = inject(HttpClient);
  private baseUrl = environment.apiUrl;

  getProducts(params: ProductParams): Observable<PaginatedResult<Product>> {
    let httpParams = new HttpParams()
      .set('PageIndex', params.pageIndex)
      .set('PageSize', params.pageSize);
    if (params.brandId) httpParams = httpParams.set('BrandId', params.brandId);
    if (params.typeId) httpParams = httpParams.set('TypeId', params.typeId);
    if (params.search) httpParams = httpParams.set('Search', params.search);
    if (params.sort) httpParams = httpParams.set('Sort', params.sort);
    return this.http.get<PaginatedResult<Product>>(this.baseUrl + 'Products', { params: httpParams });
  }

  getProduct(id: number): Observable<Product> {
    // The API wraps a single product in its Result type: { value: Product }.
    return this.http
      .get<{ value?: Product } | Product>(this.baseUrl + 'Products/' + id)
      .pipe(map((res) => ('value' in res && res.value ? res.value : (res as Product))));
  }

  getOffers(count = 8): Observable<Product[]> {
    return this.http.get<Product[]>(this.baseUrl + 'Products/offers', {
      params: new HttpParams().set('count', count),
    });
  }

  getBrands(): Observable<Brand[]> {
    return this.http.get<Brand[]>(this.baseUrl + 'Products/brands');
  }

  getTypes(): Observable<ProductType[]> {
    return this.http.get<ProductType[]>(this.baseUrl + 'Products/types');
  }
}
