import { Component, computed, input, signal } from '@angular/core';
import { ProductDetail, formatPrice, stockLabel } from './storefront-api';
import { ProductPhoto } from './product-photo';

@Component({
  selector: 'app-product-detail',
  imports: [ProductPhoto],
  templateUrl: './product-detail.html',
})
export class ProductDetailView {
  readonly product = input.required<ProductDetail>();

  protected readonly formatPrice = formatPrice;
  protected readonly choices = signal<Record<string, string>>({});
  protected readonly photoIndex = signal(0);
  private readonly values = computed(() => this.product().options.map(({ id }) => this.choices()[id]));

  protected readonly selectedVariant = computed(() => {
    const values = this.values();
    return this.product().variants.find(({ optionValueIds }) =>
      optionValueIds.length === values.length && values.every((id, i) => id === optionValueIds[i]),
    );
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

  protected choose(optionId: string, valueId: string): void {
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
}
