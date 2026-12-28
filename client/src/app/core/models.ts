export interface ProductVariant {
  id: number;
  size?: string | null;
  color?: string | null;
  stockQuantity: number;
}

export interface Product {
  id: number;
  name: string;
  description: string;
  pictureUrl: string;
  price: number;
  oldPrice?: number | null;
  discountPercentage?: number;
  productType: string;
  productBrand: string;
  stockQuantity: number;
  variants: ProductVariant[];
}

export interface Brand {
  id: number;
  name: string;
}

export interface ProductType {
  id: number;
  name: string;
}

export interface PaginatedResult<T> {
  pageIndex: number;
  pageSize: number;
  count: number;
  data: T[];
}

export type ProductSort = '' | 'NameAsc' | 'NameDesc' | 'PriceAsc' | 'PriceDesc';

export interface ProductParams {
  brandId?: number;
  typeId?: number;
  search?: string;
  sort?: ProductSort;
  pageIndex: number;
  pageSize: number;
}

export interface BasketItem {
  id: number;
  productName: string;
  pictureUrl: string;
  price: number;
  quantity: number;
  variantId?: number | null;
  size?: string | null;
  color?: string | null;
}

export interface Basket {
  id: string;
  items: BasketItem[];
  deliveryMethodId?: number | null;
  paymentIntentId?: string | null;
  clientSecret?: string | null;
  paymobCheckoutUrl?: string | null;
}

export interface User {
  displayName: string;
  email: string;
  token: string;
}

export interface DeliveryMethod {
  id: number;
  shortName: string;
  description: string;
  deliveryTime: string;
  cost: number;
}

export interface Address {
  firstName: string;
  lastName: string;
  street: string;
  city: string;
  country: string;
}

export interface OrderItem {
  productId: number;
  productName: string;
  pictureUrl: string;
  price: number;
  quantity: number;
  size?: string | null;
  color?: string | null;
}

export type OrderStatus =
  | 'Pending'
  | 'PaymentReceived'
  | 'PaymentFailed'
  | 'Shipped'
  | 'Delivered'
  | 'Cancelled';

export interface Order {
  id: number;
  buyerEmail: string;
  orderDate: string;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  subtotal: number;
  deliveryCost: number;
  total: number;
  clientSecret?: string | null;
  paymobCheckoutUrl?: string | null;
  shippingAddress: Address;
  deliveryMethod: string;
  items: OrderItem[];
}

export type PaymentMethod = 'Card' | 'Paymob' | 'CashOnDelivery';

export function paymentMethodLabel(method: PaymentMethod): string {
  switch (method) {
    case 'Card':
      return 'Card (Stripe)';
    case 'Paymob':
      return 'Card (Paymob)';
    default:
      return 'Cash on delivery';
  }
}

export interface CreateOrder {
  basketId: string;
  deliveryMethodId: number;
  shippingAddress: Address;
  paymentMethod: PaymentMethod;
  phoneNumber?: string;
}
