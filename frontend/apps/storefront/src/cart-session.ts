import { DestroyRef, computed, signal } from '@angular/core';
import { filter, firstValueFrom, fromEvent, takeUntil, timeout } from 'rxjs';
import { CartChange, CartItem, CartResult, requestCart, stockProblem } from './cart-api';
import { notifyCartContext } from './cart-context-events';
import { LoadResult, StoreIdentity, getIdentity } from './storefront-api';

export const quantityError = 'Masukkan jumlah bulat lebih dari 0 dalam rentang yang didukung.';

// Each mounted Cart or detail screen owns its requests and confirmed state.
export class CartSession {
  readonly items = signal<CartItem[] | null>(null);
  readonly reading = signal(true);
  readonly readError = signal('');
  readonly pending = signal('');
  readonly notice = signal('');
  readonly ready = computed(() => this.items() !== null && !this.reading() && !this.readError());
  readonly locked = computed(() => !this.ready() || !!this.pending());

  private readonly lifetime = new AbortController();
  private uncertain?: CartChange;
  private fetching = false;

  constructor(
    destroy: DestroyRef,
    private readonly prefix: () => string,
    private readonly onStoreIssue: (result: LoadResult<StoreIdentity>) => void,
  ) {
    destroy.onDestroy(() => this.lifetime.abort());
  }

  item(id?: string): CartItem | undefined {
    return this.items()?.find((item) => item.variantId === id);
  }

  async reload(): Promise<boolean> {
    if (this.fetching || this.pending()) return false;
    return this.read();
  }

  async act(label: string, action: () => Promise<void>): Promise<void> {
    if (this.locked()) return;
    this.pending.set(label);
    this.notice.set('');
    try {
      await action();
    } finally {
      this.pending.set('');
    }
  }

  // A preflight refresh keeps the displayed control and focus in place.
  async read(background = false): Promise<boolean> {
    if (this.fetching) return false;
    this.fetching = true;
    this.reading.set(!background);
    try {
      const result = await requestCart(this.prefix(), this.lifetime.signal);
      if (this.lifetime.signal.aborted) return false;
      if (!result.ok) {
        if (result.status === 404) await this.checkStore();
        this.readError.set(result.status === 403 || result.status === 401
          ? 'Permintaan keranjang ditolak.'
          : 'Keranjang gagal dimuat.');
        return false;
      }
      this.items.set(result.items);
      this.readError.set('');
      if (this.uncertain) {
        const { variantId, quantity } = this.uncertain;
        const item = this.item(variantId);
        const observed = quantity === undefined ? !item : item?.quantity === quantity;
        const current = quantity === undefined
          ? 'Item sudah tidak terlihat di keranjang yang terbaca.'
          : 'Jumlah yang diminta terlihat di keranjang yang terbaca.';
        this.notice.set('Perubahan belum dapat dikonfirmasi. ' + (observed
          ? current
          : 'Periksa keranjang terbaru sebelum mencoba perubahan lagi.'));
        this.uncertain = undefined;
      }
      return true;
    } finally {
      this.fetching = false;
      this.reading.set(false);
    }
  }

  async change(change: CartChange, refreshDetail?: () => void): Promise<'saved' | 'invalid' | 'review'> {
    if (this.lifetime.signal.aborted) return 'review';
    const result = await requestCart(this.prefix(), this.lifetime.signal, change);
    if (this.lifetime.signal.aborted) return 'review';
    if (result.ok) {
      if (this.items()?.length === 0 && result.items.length > 0) {
        notifyCartContext({ prefix: this.prefix(), kind: 'refilled' });
      }
      this.items.set(result.items);
      return 'saved';
    }
    if (result.status === 400) return 'invalid';

    if (result.status === 403 || result.status === 401) {
      this.readError.set('Permintaan keranjang ditolak.');
      return 'review';
    }
    this.notice.set(this.rejection(result));
    if (result.status === 0 || result.status === 408 || result.status >= 500) this.uncertain = change;
    if (result.status === 404 && !(await this.checkStore())) return 'review';
    await this.read(true);
    if (!this.lifetime.signal.aborted && result.status === 404) refreshDetail?.();
    return 'review';
  }

  private rejection(result: Extract<CartResult, { ok: false }>): string {
    if (result.status === 0 || result.status === 408 || result.status >= 500) {
      return 'Perubahan belum dapat dikonfirmasi.';
    }
    if (result.status === 404 || result.errorCode === 'UNAVAILABLE') return 'Pilihan ini tidak tersedia.';
    if (result.errorCode === 'INSUFFICIENT_STOCK') return stockProblem(result.availableQuantity);
    if (result.errorCode === 'CART_ALREADY_PROCESSED') return 'Keranjang sudah dikirim.';
    return 'Keranjang berubah. Periksa isinya sebelum mencoba lagi.';
  }

  private async checkStore(): Promise<boolean> {
    const result = await firstValueFrom(getIdentity(this.prefix()).pipe(
      filter(({ status }) => status !== 'loading'),
      takeUntil(fromEvent(this.lifetime.signal, 'abort')),
      timeout(12000),
    )).catch(() => ({ status: 'error' } as const));
    if (this.lifetime.signal.aborted) return false;
    if (result.status === 'ready') return true;
    this.onStoreIssue(result);
    return false;
  }
}
