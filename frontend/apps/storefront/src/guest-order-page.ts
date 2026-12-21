import { Component, DestroyRef, afterNextRender, computed, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { GuestOrder, isTemporary, readGuestOrder } from './checkout-api';
import { guestAccessChanges, takeGuestAccess } from './guest-order-access';
import { OrderConfirmation } from './order-confirmation';
import { ScreenFocus } from './screen-focus';

@Component({
  selector: 'app-guest-order',
  imports: [OrderConfirmation],
  template: `
    <h1 id="page-heading" tabindex="-1">Pesanan</h1>
    <p class="checkout-live" role="status">{{ loading() ? 'Memeriksa akses pesanan…' : '' }}</p>
    @if (order(); as data) {
      <app-order-confirmation [prefix]="prefix()" [order]="data" [token]="token!" />
    } @else if (error()) {
      <p id="guest-order-message" class="checkout-notice" role="status" tabindex="-1">{{ error() }}</p>
    }
    @if (retryable()) {
      <button type="button" class="control primary-control" [attr.aria-disabled]="loading()" (click)="load()">Coba buka lagi</button>
    }
  `,
  host: { '(window:pageshow)': 'restore($event)' },
})
export class GuestOrderPage {
  readonly prefix = input.required<string>();
  readonly orderId = input.required<string>();

  private readonly path = computed(() => `${this.prefix()}/orders/${this.orderId()}`);
  private readonly focus = new ScreenFocus();
  private request?: AbortController;
  protected token?: string;
  protected readonly loading = signal(false);
  protected readonly error = signal('');
  protected readonly retryable = signal(false);
  protected readonly order = signal<GuestOrder | null>(null);

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.token = undefined;
      this.request?.abort();
    });
    guestAccessChanges.pipe(takeUntilDestroyed()).subscribe((path) => {
      if (path === this.path()) this.replaceAccess();
    });
    afterNextRender(() => this.replaceAccess());
  }

  protected restore(event: PageTransitionEvent): void {
    if (event.persisted) location.reload();
  }

  protected async load(): Promise<void> {
    if (this.loading()) return;
    const from = document.activeElement;
    if (this.token) {
      const request = this.request = new AbortController();
      this.error.set('');
      this.loading.set(true);
      const result = await readGuestOrder(this.prefix(), this.orderId(), this.token, request.signal);
      if (request.signal.aborted) return;
      this.loading.set(false);
      if (result.ok) {
        this.order.set(result.data);
        this.retryable.set(false);
        this.focus.to('#page-heading', from);
        return;
      }
      if (isTemporary(result.problem)) {
        this.error.set('Pesanan belum dapat dimuat. Coba buka lagi.');
        this.retryable.set(true);
        this.focus.to('#guest-order-message', from);
        return;
      }
    }
    this.token = undefined;
    this.retryable.set(false);
    this.error.set('Pesanan tidak dapat dibuka. Gunakan tautan privat lengkap dari konfirmasi.');
    this.focus.to('#guest-order-message', from);
  }

  private replaceAccess(): void {
    this.request?.abort();
    this.loading.set(false);
    this.retryable.set(false);
    this.order.set(null);
    this.token = takeGuestAccess(this.path());
    void this.load();
  }
}
