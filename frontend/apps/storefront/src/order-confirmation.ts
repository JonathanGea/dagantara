import { Component, computed, inject, input, signal } from '@angular/core';
import { Router } from '@angular/router';
import { GuestOrder } from './checkout-api';
import { guestOrderLink, handOffGuestAccess } from './guest-order-access';
import { ScreenFocus } from './screen-focus';
import { formatPrice } from './storefront-api';

const statusLabels: Record<string, string> = {
  PENDING_PAYMENT: 'Menunggu Pembayaran',
  PAID: 'Dibayar',
  CANCELLED: 'Dibatalkan',
};
const fulfillmentLabels: Record<string, string> = {
  READY_TO_SHIP: 'Siap Dikirim',
  SHIPPED: 'Dikirim',
  RECEIVED: 'Diterima',
};
const proofLabels: Record<string, string> = {
  NOT_SUBMITTED: 'Belum ada bukti',
  PENDING: 'Sedang diperiksa',
  CHANGES_REQUESTED: 'Perlu perbaikan',
  APPROVED: 'Disetujui',
};
const dateFormat = new Intl.DateTimeFormat('id-ID', {
  dateStyle: 'long', timeStyle: 'short', timeZone: 'Asia/Jakarta',
});

@Component({
  selector: 'app-order-confirmation',
  templateUrl: './order-confirmation.html',
})
export class OrderConfirmation {
  readonly order = input.required<GuestOrder>();
  readonly prefix = input.required<string>();
  readonly token = input.required<string>();
  readonly created = input(false);

  private readonly router = inject(Router);
  private readonly focus = new ScreenFocus();
  protected readonly formatPrice = formatPrice;
  protected readonly orderPath = computed(() => `${this.prefix()}/orders/${this.order().id}`);
  protected readonly status = computed(() => statusLabels[this.order().transactionStatus] ?? this.order().transactionStatus);
  protected readonly fulfillment = computed(() => {
    const status = this.order().fulfillmentStatus;
    return status ? fulfillmentLabels[status] ?? status : 'Belum ada status pemenuhan';
  });
  protected readonly proof = computed(() => proofLabels[this.order().proofStatus] ?? this.order().proofStatus);
  protected readonly canTransfer = computed(() => {
    const order = this.order();
    return order.transactionStatus === 'PENDING_PAYMENT' && !order.reservationExpired &&
      order.proofStatus === 'NOT_SUBMITTED';
  });
  protected readonly address = computed(() => {
    const { detail, village, district, city, province, postalCode } = this.order().destination;
    return [detail, village, district, city, province, postalCode].filter((part) => part?.trim()).join(', ');
  });
  protected readonly copyMessage = signal('');
  protected readonly manual = signal(false);
  protected readonly copying = signal(false);
  protected readonly link = computed(() => guestOrderLink(this.orderPath(), this.token()));

  protected formatDate(value: string): string {
    return dateFormat.format(new Date(value)) + ' WIB';
  }

  protected async copy(): Promise<void> {
    if (this.copying()) return;
    const from = document.activeElement;
    this.copying.set(true);
    this.copyMessage.set('');
    try {
      await navigator.clipboard.writeText(this.link());
      this.manual.set(false);
      this.copyMessage.set('Tautan privat disalin.');
    } catch {
      this.manual.set(true);
      this.copyMessage.set('Pilih dan salin tautan privat dari kolom berikut.');
      this.focus.to('#private-order-link', from);
    } finally {
      this.copying.set(false);
    }
  }

  protected open(): void {
    const path = this.orderPath();
    handOffGuestAccess(path, this.token());
    void this.router.navigateByUrl(path);
  }
}
