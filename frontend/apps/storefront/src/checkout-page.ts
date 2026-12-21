import {
  Component, DestroyRef, afterNextRender, computed, inject, input, output, signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { filter, firstValueFrom, fromEvent, takeUntil, timeout } from 'rxjs';
import { CartSession } from './cart-session';
import { cartContextChannel, notifyCartContext } from './cart-context-events';
import {
  CheckoutLine, CheckoutProblem, CheckoutQuote, CheckoutReceipt, isTemporary, requestQuote, submitCheckout,
} from './checkout-api';
import { OrderConfirmation } from './order-confirmation';
import { ScreenFocus } from './screen-focus';
import { LoadResult, StoreIdentity, formatPrice, getIdentity } from './storefront-api';

const fields = [
  { key: 'buyerName', label: 'Nama pembeli' },
  { key: 'buyerPhone', label: 'Nomor HP', type: 'tel' },
  { key: 'buyerEmail', label: 'Email (opsional)', type: 'email', optional: true },
  { key: 'detail', label: 'Detail alamat', hint: 'Isi jalan dan nomor rumah atau identitas bangunan.' },
  { key: 'province', label: 'Provinsi' },
  { key: 'city', label: 'Kabupaten/kota' },
  { key: 'district', label: 'Kecamatan' },
  { key: 'postalCode', label: 'Kode pos', inputMode: 'numeric' },
  { key: 'village', label: 'Kelurahan/desa (opsional)', optional: true },
  { key: 'landmark', label: 'Patokan (opsional)', optional: true },
] as const;

type FieldKey = typeof fields[number]['key'];
type Fields = Partial<Record<FieldKey, string>>;
type Step = 'form' | 'review' | 'repair' | 'uncertain' | 'denied';
type Remediation = 'shipping' | 'transfer' | 'quote';

function lineLabel(item: CheckoutLine): string {
  return [item.productName, item.variantName].filter(Boolean).join(' · ');
}

@Component({
  selector: 'app-checkout',
  imports: [RouterLink, OrderConfirmation],
  templateUrl: './checkout-page.html',
  host: { '(window:pageshow)': 'restore($event)' },
})
export class CheckoutPage {
  readonly prefix = input.required<string>();
  readonly storeIssue = output<LoadResult<StoreIdentity>>();

  private readonly lifetime = new AbortController();
  private readonly destroy = inject(DestroyRef);
  private readonly focus = new ScreenFocus();
  protected readonly cart = new CartSession(this.destroy, this.prefix, (result) => this.storeIssue.emit(result));
  protected readonly cartPath = computed(() => this.prefix() + '/cart');
  protected readonly blocked = computed(() => this.cart.items()?.some((item) => item.status !== 'AVAILABLE') ?? false);
  protected readonly groups = [
    { label: 'Kontak', fields: fields.slice(0, 3) },
    { label: 'Alamat pengiriman', fields: fields.slice(3) },
  ];
  protected readonly formatPrice = formatPrice;
  protected readonly lineLabel = lineLabel;
  protected readonly step = signal<Step>('form');
  protected readonly busy = signal('');
  protected readonly message = signal('');
  protected readonly remediation = signal<Remediation | null>(null);
  protected readonly issues = signal<string[]>([]);
  protected readonly changes = signal<string[]>([]);
  protected readonly draft = signal<Fields>({});
  protected readonly errors = signal<Fields>({});
  protected readonly quote = signal<CheckoutQuote | null>(null);
  protected readonly receipt = signal<CheckoutReceipt | null>(null);
  protected readonly validation = computed(() => fields.filter(({ key }) => !!this.errors()[key]));
  protected readonly heading = computed(() => {
    if (this.receipt()) return 'Pesanan dibuat';
    switch (this.step()) {
      case 'review': return 'Tinjau pesanan';
      case 'repair': return 'Perbaiki keranjang';
      case 'uncertain': return 'Hasil pesanan belum dapat dipastikan';
      case 'denied': return 'Pesanan belum dapat dikonfirmasi';
      default: return 'Checkout sebagai tamu';
    }
  });
  private attempt?: { prefix: string; payload: string };
  private contextChanged = false;

  constructor() {
    const channel = cartContextChannel();
    if (channel) channel.onmessage = ({ data }) => {
      if (!data || data.prefix !== this.prefix() || (data.kind !== 'processed' && data.kind !== 'refilled')) return;
      if (!this.attempt) return;
      this.contextChanged = true;
      if (!this.busy() && this.step() === 'uncertain') this.loseContext();
    };
    this.destroy.onDestroy(() => {
      channel?.close();
      this.attempt = undefined;
      this.lifetime.abort();
    });
    afterNextRender(() => {
      this.focus.to('#page-heading');
      void this.reloadCart();
    });
  }

  protected restore(event: PageTransitionEvent): void {
    if (event.persisted) location.reload();
  }

  protected async reloadCart(): Promise<void> {
    const from = document.activeElement;
    if (await this.cart.reload() && from?.matches('[data-checkout-cart-retry]')) this.focus.to('#page-heading', from);
  }

  protected editField(key: FieldKey, value: string): void {
    if (this.busy()) return;
    this.draft.update((draft) => ({ ...draft, [key]: value }));
    this.errors.update((errors) => ({ ...errors, [key]: undefined }));
    this.quote.set(null);
  }

  protected focusField(event?: Event, key: FieldKey = 'detail'): void {
    event?.preventDefault();
    document.getElementById('checkout-' + key)?.focus();
  }

  protected edit(): void {
    if (this.busy()) return;
    this.clearMessages();
    this.quote.set(null);
    this.step.set('form');
    this.focus.to('#page-heading');
  }

  protected async review(event?: Event): Promise<void> {
    event?.preventDefault();
    if (this.busy() || this.cart.locked() || this.blocked() || !this.cart.items()?.length || this.attempt) return;
    const from = document.activeElement;
    this.clearMessages();
    const data = this.checkoutData();
    const errors: Fields = {};
    for (const field of fields) {
      if (!('optional' in field) && !this.draft()[field.key]?.trim()) errors[field.key] = 'Wajib diisi.';
    }
    if (data.buyerEmail && document.querySelector<HTMLInputElement>('#checkout-buyerEmail')?.validity.typeMismatch) {
      errors.buyerEmail = 'Masukkan alamat email yang valid.';
    }
    this.errors.set(errors);
    if (this.validation().length) {
      this.focus.to('#checkout-' + this.validation()[0].key, from);
      return;
    }

    this.busy.set('Menghitung ringkasan…');
    this.quote.set(null);
    const result = await requestQuote(this.prefix(), data.destination, this.lifetime.signal);
    if (this.lifetime.signal.aborted) return;
    if (result.ok) {
      this.quote.set(result.data);
      this.step.set('review');
      this.focus.to('#page-heading', from);
    } else {
      await this.reject(result.problem, from, false);
    }
    this.busy.set('');
  }

  protected async send(): Promise<void> {
    if (this.busy() || !['review', 'uncertain'].includes(this.step())) return;
    const prior = this.attempt;
    if (this.contextChanged && prior) {
      this.loseContext();
      return;
    }
    if (!prior) {
      const quote = this.quote();
      if (!quote || this.step() !== 'review') return;
      this.attempt = {
        prefix: this.prefix(),
        payload: JSON.stringify({
          idempotencyKey: Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
            byte.toString(16).padStart(2, '0')).join(''),
          confirmationFingerprint: quote.confirmationFingerprint,
          ...this.checkoutData(),
        }),
      };
    }
    const attempt = this.attempt!;
    const from = document.activeElement;
    this.busy.set('Mengirim pesanan…');
    const result = await submitCheckout(attempt.prefix, attempt.payload, this.lifetime.signal);
    if (this.lifetime.signal.aborted) return;

    if (result.ok) {
      this.attempt = undefined;
      this.draft.set({});
      this.quote.set(null);
      this.clearMessages();
      this.receipt.set(result.data);
      notifyCartContext({ prefix: attempt.prefix, kind: 'processed' });
      this.focus.to('#page-heading', from);
    } else if (isTemporary(result.problem)) {
      if (this.contextChanged) this.loseContext(from);
      else {
        this.step.set('uncertain');
        this.focus.to('#page-heading', from);
      }
    } else {
      this.attempt = undefined;
      this.contextChanged = false;
      await this.reject(result.problem, from, !!prior);
    }
    this.busy.set('');
  }

  private checkoutData() {
    const draft = this.draft();
    const read = (key: FieldKey) => draft[key]?.trim() ?? '';
    return {
      buyerName: read('buyerName'), buyerPhone: read('buyerPhone'), buyerEmail: read('buyerEmail') || null,
      destination: {
        detail: read('detail'), province: read('province'), city: read('city'),
        district: read('district'), postalCode: read('postalCode'),
        village: read('village') || null, landmark: read('landmark') || null,
      },
    };
  }

  private clearMessages(): void {
    this.message.set('');
    this.remediation.set(null);
    this.issues.set([]);
    this.changes.set([]);
  }

  private async reject(problem: CheckoutProblem, from: Element | null, replay: boolean): Promise<void> {
    const oldQuote = this.quote();
    this.clearMessages();
    if (problem.errorCode === 'CONFIRMATION_STALE' && problem.latestQuote) {
      this.changes.set(this.describeChanges(oldQuote, problem.latestQuote));
      this.quote.set(problem.latestQuote);
      this.step.set('review');
      this.message.set('Rincian pesanan berubah. Tinjau kembali sebelum mengirim.');
      this.focus.to('#checkout-message', from);
      return;
    }

    this.quote.set(null);
    this.step.set('form');
    if (problem.status === 400) {
      const errors: Fields = {};
      for (const name of problem.violations) {
        const field = fields.find(({ key }) => key === name.replace(/^destination\./, ''));
        if (field) errors[field.key] = field.key === 'buyerEmail'
          ? 'Masukkan alamat email yang valid.' : 'Periksa dan isi kolom ini.';
      }
      this.errors.set(errors);
      this.message.set('Periksa kontak dan lengkapi alamat pengiriman, lalu tinjau kembali.');
      const first = this.validation()[0];
      this.focus.to(first ? '#checkout-' + first.key : '#checkout-message', from);
      return;
    }

    switch (problem.errorCode) {
      case 'SHIPPING_UNAVAILABLE':
        this.message.set('Pengiriman reguler belum tersedia untuk tujuan atau pengaturan toko saat ini.');
        this.remediation.set('shipping');
        break;
      case 'TRANSFER_INSTRUCTIONS_MISSING':
        this.message.set('Instruksi transfer toko belum tersedia.');
        this.remediation.set('transfer');
        break;
      case 'CART_ITEMS_UNAVAILABLE':
      case 'INSUFFICIENT_STOCK':
      case 'RESERVATION_CONFLICT':
      case 'CART_EMPTY':
        this.step.set('repair');
        this.message.set(problem.errorCode === 'CART_EMPTY'
          ? 'Keranjang sekarang kosong.' : 'Ketersediaan pilihan di keranjang berubah.');
        this.issues.set(problem.items.map(({ variantId, reason, availableQuantity }) => {
          const item = oldQuote?.items.find((line) => line.variantId === variantId);
          const cartItem = this.cart.item(variantId);
          const label = item ? lineLabel(item) : cartItem
            ? [cartItem.productName, ...cartItem.variantLabels].join(' · ') : 'Pilihan keranjang';
          const reasonLabel = reason === 'UNAVAILABLE' ? 'Tidak tersedia' : availableQuantity === undefined
            ? 'Stok tidak cukup' : `Stok tersedia: ${availableQuantity}`;
          return `${label} · ${reasonLabel}`;
        }));
        break;
      case 'CART_ALREADY_PROCESSED':
      case 'IDEMPOTENCY_CONFLICT':
        this.step.set('denied');
        this.message.set(problem.errorCode === 'CART_ALREADY_PROCESSED'
          ? 'Keranjang sudah dikirim. Buka konfirmasi sebelumnya atau gunakan tautan privat yang sudah disalin.'
          : 'Upaya pengiriman tidak cocok. Gunakan konfirmasi sebelumnya jika tersedia.');
        break;
      default:
        if (problem.status === 404) {
          const result = await firstValueFrom(getIdentity(this.prefix()).pipe(
            filter(({ status }) => status !== 'loading'),
            takeUntil(fromEvent(this.lifetime.signal, 'abort')), timeout(12000),
          )).catch(() => ({ status: 'error' } as const));
          if (this.lifetime.signal.aborted) return;
          if (result.status !== 'ready') {
            this.draft.set({});
            this.storeIssue.emit(result);
            return;
          }
        }
        if ([401, 403, 404].includes(problem.status)) {
          this.step.set('denied');
          this.message.set(replay ? 'Upaya lama belum dapat dikonfirmasi dari toko ini.'
            : 'Permintaan checkout ditolak. Kembali ke keranjang untuk memeriksa isinya.');
        } else {
          this.message.set('Ringkasan belum dapat diperbarui. Coba tinjau kembali.');
          this.remediation.set('quote');
        }
    }
    this.focus.to(this.step() === 'form' ? '#checkout-message' : '#page-heading', from);
  }

  private loseContext(from = document.activeElement): void {
    this.attempt = undefined;
    this.draft.set({});
    this.quote.set(null);
    this.step.set('denied');
    this.message.set('Keranjang berubah di tab lain. Upaya lama belum dapat dikonfirmasi di sini. Gunakan konfirmasi sebelumnya jika tersedia.');
    this.focus.to('#page-heading', from);
  }

  private describeChanges(before: CheckoutQuote | null, after: CheckoutQuote): string[] {
    if (!before) return [];
    const changes = after.items.flatMap((item) => {
      const old = before.items.find((line) => line.variantId === item.variantId);
      if (!old) return [`${lineLabel(item)} ditambahkan.`];
      if (old.quantity === item.quantity && old.unitPriceIdr === item.unitPriceIdr) return [];
      return [`${lineLabel(item)} diperbarui menjadi ${item.quantity} × ${formatPrice(item.unitPriceIdr)}.`];
    });
    for (const old of before.items) {
      if (!after.items.some((line) => line.variantId === old.variantId)) changes.push(`${lineLabel(old)} dihapus.`);
    }
    if (before.shippingFeeIdr !== after.shippingFeeIdr) {
      changes.push(`Ongkir berubah menjadi ${formatPrice(after.shippingFeeIdr)}.`);
    }
    if (before.totalIdr === after.totalIdr) changes.push('Total tetap sama. Setujui kembali ringkasan ini sebelum mengirim.');
    return changes;
  }
}
