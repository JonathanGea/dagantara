import {
  Component, DestroyRef, ElementRef, afterEveryRender, afterNextRender, computed, inject, input, output, signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { CartItem, cartIncreaseProblem, parseQuantity } from './cart-api';
import { CartSession, quantityError } from './cart-session';
import { LoadResult, StoreIdentity } from './storefront-api';

interface QuantityEditor {
  variantId: string;
  original: bigint;
  draft: string;
}

@Component({
  selector: 'app-cart-page',
  imports: [RouterLink],
  templateUrl: './cart-page.html',
  host: { '(window:pageshow)': 'restore($event)' },
})
export class CartPage {
  protected readonly noStock = 0n;
  readonly prefix = input.required<string>();
  readonly checkoutReturn = input<'checkout' | 'repair'>();
  readonly storeIssue = output<LoadResult<StoreIdentity>>();

  protected readonly cart = new CartSession(
    inject(DestroyRef), this.prefix, (result) => this.storeIssue.emit(result),
  );
  protected readonly editor = signal<QuantityEditor | null>(null);
  protected readonly inputError = signal('');
  protected readonly blockedItem = computed(() => this.cart.items()?.find((item) => item.status !== 'AVAILABLE'));
  protected readonly canCheckout = computed(() =>
    !this.cart.locked() && !this.editor() && !!this.cart.items()?.length && !this.blockedItem());
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  private focusAfterRender?: { target: string; from: Element | null };

  constructor() {
    afterNextRender(async () => {
      const from = document.activeElement;
      await this.cart.reload();
      if (this.checkoutReturn()) {
        const blocked = this.blockedItem();
        const target = this.checkoutReturn() === 'repair'
          ? blocked ? `[data-item="${blocked.variantId}"]` : '[data-cart-result]'
          : this.canCheckout() ? '[data-checkout-link]' : '[data-cart-result]';
        this.focus(target, from);
      }
    });
    afterEveryRender(() => {
      const focus = this.focusAfterRender;
      this.focusAfterRender = undefined;
      if (!focus) return;
      if (document.activeElement === focus.from ||
          (document.activeElement === document.body && !focus.from?.isConnected) ||
          (this.checkoutReturn() && document.activeElement?.id === 'content')) {
        this.element.nativeElement.querySelector<HTMLElement>(focus.target)?.focus();
      }
    });
  }

  protected rememberCheckout(event: MouseEvent): void {
    if (event.button === 0 && !event.ctrlKey && !event.shiftKey && !event.altKey && !event.metaKey) {
      history.replaceState({ ...history.state, checkoutReturn: 'checkout' }, '');
    }
  }

  protected focusBlocked(): void {
    const item = this.blockedItem();
    if (!this.cart.locked() && item) this.element.nativeElement
      .querySelector<HTMLElement>(`[data-item="${item.variantId}"]`)?.focus();
  }

  protected restore(event: PageTransitionEvent): void {
    if (event.persisted) void this.reload();
  }

  protected async reload(): Promise<void> {
    const from = document.activeElement;
    const restored = await this.cart.reload();
    if (!restored) return;
    this.reviewEditor();
    if (from?.matches('[data-cart-retry]')) this.focus('[data-cart-result]', from);
  }

  protected itemLabel(item: CartItem): string {
    return [item.productName, ...item.variantLabels].join(' · ');
  }

  protected openEditor(item: CartItem): void {
    if (this.cart.locked() || this.editor()) return;
    this.cart.notice.set('');
    this.inputError.set('');
    this.editor.set({ variantId: item.variantId, original: item.quantity, draft: item.quantity.toString() });
    this.focus('#cart-quantity');
  }

  protected draft(value: string): void {
    this.inputError.set('');
    this.editor.update((editor) => editor && { ...editor, draft: value });
  }

  protected closeEditor(from = document.activeElement): void {
    const id = this.editor()?.variantId;
    this.editor.set(null);
    this.inputError.set('');
    if (id) this.focus(`[data-edit="${id}"]`, from);
  }

  protected async save(event: Event, item: CartItem): Promise<void> {
    event.preventDefault();
    const editor = this.editor();
    if (!editor || this.cart.locked()) return;
    const from = document.activeElement;
    const quantity = parseQuantity(editor.draft);
    if (quantity === undefined) {
      this.rejectInput(quantityError, from);
      return;
    }
    if (editor.original !== item.quantity) {
      this.reviewEditor();
      this.focus('#cart-quantity', from);
      return;
    }
    if (quantity === item.quantity) {
      this.closeEditor(from);
      return;
    }
    const problem = cartIncreaseProblem(item, quantity);
    if (problem) {
      this.rejectInput(problem, from);
      return;
    }
    this.inputError.set('');
    await this.cart.act('Menyimpan…', async () => {
      const result = await this.cart.change({ variantId: item.variantId, quantity });
      if (result === 'saved') {
        this.cart.notice.set(`Jumlah disimpan. ${item.productName}: ${this.cart.item(item.variantId)?.quantity}.`);
        this.closeEditor(from);
      } else if (result === 'invalid') {
        this.rejectInput(quantityError, from);
      } else {
        this.reviewEditor();
        this.focus('#cart-quantity', from);
      }
    });
  }

  protected async remove(item: CartItem): Promise<void> {
    if (this.editor()) return;
    const from = document.activeElement;
    const items = this.cart.items() ?? [];
    const index = items.indexOf(item);
    await this.cart.act('Menghapus…', async () => {
      const result = await this.cart.change({ variantId: item.variantId });
      if (result === 'saved') this.cart.notice.set(`${this.itemLabel(item)} dihapus.`);
      if (!this.cart.item(item.variantId)) {
        const remaining = this.cart.items() ?? [];
        const neighbor = remaining[index] ?? remaining[index - 1];
        this.focus(neighbor ? `[data-item="${neighbor.variantId}"]` : '#empty-cart', from);
      }
    });
  }

  private reviewEditor(): void {
    const editor = this.editor();
    if (!editor) return;
    const current = this.cart.item(editor.variantId);
    if (!current) {
      this.editor.set(null);
      this.inputError.set('');
    } else if (editor.original !== current.quantity) {
      this.editor.set({ ...editor, original: current.quantity });
      this.inputError.set('Jumlah tersimpan berubah. Periksa kembali draf sebelum menyimpan.');
    }
  }

  private rejectInput(message: string, from: Element | null): void {
    this.inputError.set(message);
    this.focus('#cart-quantity', from);
  }

  private focus(target: string, from = document.activeElement): void {
    this.focusAfterRender = { target, from };
  }
}
