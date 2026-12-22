import { DOCUMENT, Location } from '@angular/common';
import { Component, Injector, afterNextRender, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AccessRequestFailure, TenantAdminAccess } from '../../core/tenant-admin-access';
import { ordersPage } from '../../layout/navigation';
import {
  OrderEvent, OrderPagination, OrderSummary, OrderView, actorLabels, eventLabels, fulfillmentLabels,
  historyResults, methodLabels, orderIdPattern, parseOrderJson, proofLabels, readOrders, rupiah, transactionLabels, wib,
} from './order-view';

type Panel<T> =
  | { state: 'loading' | 'error' | 'denied' | 'missing' }
  | { state: 'ready'; data: T };

interface OrderRead {
  url: string;
  verification: number;
  controller: AbortController;
}

@Component({
  imports: [RouterLink],
  templateUrl: './order-page.html',
  styleUrl: './order-page.css',
  host: { 'data-orders': '' },
})
export class OrderPage {
  private readonly access = inject(TenantAdminAccess);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly location = inject(Location);
  private readonly document = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  private readonly params = toSignal(this.route.paramMap, { requireSync: true });
  private readonly query = toSignal(this.route.queryParamMap, { requireSync: true });
  private readonly retryCount = signal(0);
  private currentRead?: OrderRead;
  private deniedUrl?: string;
  private listFocusId?: string;
  private lastUrl?: string;

  protected readonly id = computed(() => this.params().get('orderId'));
  protected readonly page = computed(() => {
    const value = this.query().get('page') ?? '0';
    const index = Number(value);
    return /^\d+$/.test(value) && Number.isSafeInteger(index) ? Math.min(index, 2_147_483_647) : 0;
  });
  private readonly shopSlug = this.route.snapshot.pathFromRoot.find((route) => route.paramMap.has('shopSlug'))?.paramMap.get('shopSlug');
  protected readonly listPath = `${this.shopSlug ? '/' + encodeURIComponent(this.shopSlug) : ''}/admin/${ordersPage.path}`;
  protected readonly panel = signal<Panel<{ rows: OrderSummary[]; meta: OrderPagination } | OrderView>>({ state: 'loading' });
  protected readonly list = computed(() => {
    const panel = this.panel();
    return panel.state === 'ready' && 'rows' in panel.data ? panel.data : null;
  });
  protected readonly order = computed(() => {
    const panel = this.panel();
    return panel.state === 'ready' && 'items' in panel.data ? panel.data : null;
  });
  protected readonly history = signal<Panel<OrderEvent[]>>({ state: 'loading' });

  protected readonly rupiah = rupiah;
  protected readonly transactionLabels = transactionLabels;
  protected readonly fulfillmentLabels = fulfillmentLabels;
  protected readonly proofLabels = proofLabels;
  protected readonly actorLabels = actorLabels;
  protected readonly eventLabels = eventLabels;
  protected readonly historyResults = historyResults;
  protected readonly methodLabels = methodLabels;

  protected formatTime(value: string): string {
    return `${wib.format(new Date(value))} WIB`;
  }

  protected destination(value: OrderView['destination']): string {
    return [value.detail, value.village, value.district, value.city, value.province, value.postalCode].filter(Boolean).join(', ');
  }

  constructor() {
    effect((onCleanup) => {
      const id = this.id();
      const page = this.page();
      const verification = this.access.verification();
      this.retryCount();
      if (!this.access.hasPermission(readOrders)) {
        this.panel.set({ state: 'loading' });
        this.history.set({ state: 'loading' });
        return;
      }

      const url = this.router.url;
      const read = { url, verification, controller: new AbortController() };
      this.currentRead = read;
      onCleanup(() => read.controller.abort());
      if (this.lastUrl !== url) {
        if (this.deniedUrl !== url) this.deniedUrl = undefined;
        this.lastUrl = url;
        const state = this.location.getState() as { orderFocus?: string };
        this.listFocusId = !id ? state.orderFocus : undefined;
        if (!this.listFocusId) this.focusAfterRender('order-title');
      }

      this.history.set({ state: 'loading' });
      if (this.deniedUrl === url) {
        this.panel.set({ state: 'denied' });
        this.focusAfterRender('order-denied');
        return;
      }
      this.panel.set({ state: 'loading' });
      if (id && !orderIdPattern.test(id)) {
        this.panel.set({ state: 'missing' });
        this.focusAfterRender('order-missing');
        return;
      }
      void (id ? this.readDetail(id, read) : this.readList(page, read));
    });
  }

  protected rememberOrder(event: MouseEvent, id: string): void {
    if (event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const state = this.location.getState() as object;
    this.location.replaceState(this.location.path(), '', { ...state, orderFocus: id });
  }

  protected retry(): void {
    if (this.panel().state === 'loading') return;
    this.deniedUrl = undefined;
    this.retryCount.update((count) => count + 1);
    this.focusAfterRender('order-title');
  }

  protected retryHistory(id: string): void {
    const read = this.currentRead;
    if (read && this.history().state === 'error' && this.isCurrent(read)) {
      void this.readHistory(id, read);
      this.focusAfterRender('order-history-title');
    }
  }

  private async readList(page: number, read: OrderRead): Promise<void> {
    try {
      const { data: rows, meta } = await this.access.request<OrderSummary[]>(
        `orders?page=${page}&size=20`, { signal: read.controller.signal, notifyUnauthorized: false, parseJson: parseOrderJson },
      );
      if (!this.isCurrent(read)) return;
      if (!meta) throw new Error('Order pagination missing');
      if (meta.totalElements > 0 && page >= meta.totalPages) {
        const state = this.location.getState() as object;
        await this.router.navigate([this.listPath], { queryParams: { page: meta.totalPages - 1 }, replaceUrl: true, state });
        return;
      }
      this.panel.set({ state: 'ready', data: { rows, meta } });
      if (this.listFocusId) {
        this.focusAfterRender(`order-link-${this.listFocusId}`, 'order-title');
        this.listFocusId = undefined;
      }
    } catch (error) {
      this.handleError(error, read);
    }
  }

  private async readDetail(id: string, read: OrderRead): Promise<void> {
    try {
      const { data } = await this.access.request<OrderView>(`orders/${id}`, {
        signal: read.controller.signal, notifyUnauthorized: false, parseJson: parseOrderJson,
      });
      if (!this.isCurrent(read)) return;
      this.panel.set({ state: 'ready', data });
      void this.readHistory(id, read);
    } catch (error) {
      this.handleError(error, read);
    }
  }

  private async readHistory(id: string, read: OrderRead): Promise<void> {
    this.history.set({ state: 'loading' });
    try {
      const { data } = await this.access.request<OrderEvent[]>(`orders/${id}/history`, { signal: read.controller.signal, notifyUnauthorized: false });
      if (this.isCurrent(read)) this.history.set({ state: 'ready', data });
    } catch (error) {
      this.handleError(error, read, true);
    }
  }

  private isCurrent(read: OrderRead): boolean {
    return read === this.currentRead && !read.controller.signal.aborted &&
      read.url === this.router.url && read.verification === this.access.verification() &&
      this.access.hasPermission(readOrders);
  }

  private handleError(error: unknown, read: OrderRead, historyOnly = false): void {
    if (!this.isCurrent(read)) return;
    if (error instanceof AccessRequestFailure) {
      if (error.status === 401) {
        this.access.unauthorized.next();
        return;
      }
      if (error.status === 403) {
        this.deniedUrl = read.url;
        this.panel.set({ state: 'denied' });
        this.history.set({ state: 'loading' });
        this.access.recheckRequested.next();
        return;
      }
      if (error.status === 404 && this.id()) {
        this.panel.set({ state: 'missing' });
        this.history.set({ state: 'loading' });
        this.focusAfterRender('order-missing');
        return;
      }
    }
    if (historyOnly) this.history.set({ state: 'error' });
    else this.panel.set({ state: 'error' });
  }

  private focusAfterRender(id: string, fallback?: string): void {
    const focused = this.document.activeElement;
    const url = this.router.url;
    afterNextRender(() => {
      const active = this.document.activeElement;
      if (url !== this.router.url || active !== focused && active !== this.document.body) return;
      if (active === focused && active !== this.document.body &&
          !active?.closest('[data-orders], [data-orders-menu], #app-main, .sidebar-toggle, admin-access-recovery')) return;
      const target = this.document.getElementById(id) ?? (fallback ? this.document.getElementById(fallback) : null);
      target?.focus();
    }, { injector: this.injector });
  }
}
