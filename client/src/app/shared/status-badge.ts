import { Component, computed, input } from '@angular/core';
import { OrderStatus } from '../core/models';

@Component({
  selector: 'app-status-badge',
  template: `<span class="badge" [class]="badgeClass()">{{ label() }}</span>`,
})
export class StatusBadge {
  status = input.required<OrderStatus>();

  label = computed(() => {
    switch (this.status()) {
      case 'PaymentReceived': return 'Paid';
      case 'PaymentFailed': return 'Payment failed';
      default: return this.status();
    }
  });

  badgeClass = computed(() => {
    switch (this.status()) {
      case 'Pending': return 'badge badge-pending';
      case 'PaymentReceived': return 'badge badge-paid';
      case 'Shipped': return 'badge badge-shipped';
      case 'Delivered': return 'badge badge-delivered';
      case 'Cancelled': return 'badge badge-cancelled';
      case 'PaymentFailed': return 'badge badge-failed';
    }
  });
}
