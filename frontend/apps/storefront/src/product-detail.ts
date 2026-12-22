import {
  Component, DestroyRef, ElementRef, afterEveryRender, afterNextRender, computed, inject, input, linkedSignal,
  output, signal, viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { cartIncreaseProblem } from './cart-api';
import { CartSession, quantityError } from './cart-session';
import { LoadResult, ProductDetail, StoreIdentity, formatPrice, stockLabel } from './storefront-api';
import { ProductPhoto } from './product-photo';

@Component({
  selector: 'app-product-detail',
  imports: [ProductPhoto, RouterLink],
  templateUrl: './product-detail.html',
})
export class ProductDetailView {
  readonly product = input.required<ProductDetail>();
  readonly prefix = input.required<string>();
  readonly restoreCartLink = input(false);
  readonly restoredChoices = input<Record<string, string>>();
  readonly storeIssue = output<LoadResult<StoreIdentity>>();
  readonly refreshDetail = output<void>();
  readonly leavingForCart = output<{ event: MouseEvent; choices: Record<string, string> }>();

  private readonly addControl = viewChild<ElementRef<HTMLButtonElement>>('addControl');
  private readonly cartLink = viewChild<ElementRef<HTMLAnchorElement>>('cartLink');
  private revision = 0;
  private restoredLink = false;
  protected readonly cart = new CartSession(
    inject(DestroyRef), this.prefix, (result) => this.storeIssue.emit(result),
  );

  protected readonly formatPrice = formatPrice;
  protected readonly choices = linkedSignal(() => this.restoredChoices() ?? {});
  protected readonly photoIndex = signal(0);
  private readonly values = computed(() => this.product().options.map(({ id }) => this.choices()[id]));

  protected readonly selectedVariant = computed(() => {
    const values = this.values();
    return this.product().variants.find(({ optionValueIds }) =>
      optionValueIds.length === values.length && values.every((id, i) => id === optionValueIds[i]),
    );
  });
  protected readonly selectedItem = computed(() => this.cart.item(this.selectedVariant()?.id));
  protected readonly canAdd = computed(() => {
    if (this.cart.locked() || this.selectedVariant()?.availability !== 'IN_STOCK') return false;
    const item = this.selectedItem();
    return !item || !cartIncreaseProblem(item, item.quantity + 1n);
  });
  protected readonly availabilityLabel = computed(() => {
    const variant = this.selectedVariant();
    if (variant) return stockLabel(variant.availability);
    if (this.values().some((value) => !value)) return 'Lengkapi pilihan produk';
    return 'Kombinasi tidak disediakan';
  });
  protected readonly gallery = computed(() => {
    const media = this.product().media;
    for (const value of this.values()) {
      if (!value) continue;
      const matches = media.filter(({ optionValueIds }) => optionValueIds.includes(value));
      if (matches.length) return matches;
    }
    return media;
  });
  protected readonly photo = computed(() => this.gallery()[this.photoIndex()]);

  constructor() {
    afterNextRender(() => void this.cart.reload());
    afterEveryRender(() => {
      const link = this.cartLink()?.nativeElement;
      if (!link || this.restoredLink || !this.restoreCartLink()) return;
      this.restoredLink = true;
      if (document.activeElement?.matches('main')) link.focus();
    });
  }

  protected choose(optionId: string, valueId: string): void {
    this.revision++;
    if (!this.cart.pending() && !this.cart.readError()) this.cart.notice.set('');
    const previous = this.gallery();
    this.choices.update((values) => ({ ...values, [optionId]: valueId }));
    const current = this.gallery();
    if (previous.length !== current.length || previous.some(({ id }, index) => id !== current[index].id)) {
      this.photoIndex.set(0);
    }
  }

  protected movePhoto(offset: number): void {
    const count = this.gallery().length;
    this.photoIndex.update((index) => (index + offset + count) % count);
  }

  protected async reloadCart(event: MouseEvent): Promise<void> {
    const from = event.currentTarget;
    if (await this.cart.reload() && (document.activeElement === from || document.activeElement === document.body)) {
      this.addControl()?.nativeElement.focus();
    }
  }

  protected async add(): Promise<void> {
    const variant = this.selectedVariant();
    if (!variant || !this.canAdd()) return;
    const revision = this.revision;
    const displayed = this.selectedItem()?.quantity ?? 0n;
    await this.cart.act('Menambahkan…', async () => {
      if (!(await this.cart.read(true)) || revision !== this.revision || variant.id !== this.selectedVariant()?.id) return;
      const current = this.cart.item(variant.id);
      if ((current?.quantity ?? 0n) !== displayed) {
        this.cart.notice.set('Jumlah di keranjang berubah. Periksa jumlah terbaru sebelum menambah lagi.');
        return;
      }
      const quantity = displayed + 1n;
      const problem = current && cartIncreaseProblem(current, quantity);
      if (problem) {
        this.cart.notice.set(problem);
        return;
      }
      const result = await this.cart.change({ variantId: variant.id, quantity }, () => this.refreshDetail.emit());
      if (result === 'saved' && revision === this.revision) {
        this.cart.notice.set(`Jumlah di keranjang: ${this.cart.item(variant.id)?.quantity}.`);
      } else if (result === 'invalid') {
        this.cart.notice.set(quantityError);
      }
    });
  }
}
