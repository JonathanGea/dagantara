import { Component, ElementRef, afterEveryRender, computed, inject, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { NavigationEnd, NavigationStart, Router, RouterLink } from '@angular/router';
import { Observable, Subject, combineLatest, filter, firstValueFrom, map, of, startWith, switchMap, tap } from 'rxjs';
import { CartPage } from './cart-page';
import { CheckoutPage } from './checkout-page';
import { GuestOrderPage } from './guest-order-page';
import {
  LoadResult, ProductDetail, ProductPage, StoreIdentity, formatPrice, getIdentity, getProducts, loading, stockLabel,
} from './storefront-api';
import { ProductDetailView } from './product-detail';
import { ProductPhoto } from './product-photo';
import { StorefrontRoute, readStorefrontRoute } from './storefront-route';

interface View {
  route?: StorefrontRoute;
  identity: LoadResult<StoreIdentity>;
  catalog: LoadResult<ProductPage | ProductDetail>;
}

@Component({
  imports: [RouterLink, CartPage, CheckoutPage, GuestOrderPage, ProductDetailView, ProductPhoto],
  templateUrl: './storefront-page.html',
})
export class StorefrontPage {
  private readonly router = inject(Router);
  private readonly title = inject(Title);
  private readonly main = viewChild<ElementRef<HTMLElement>>('main');
  private readonly retryStore = new Subject<void>();
  private readonly retryCatalog = new Subject<boolean>();
  private readonly checkedIdentity = signal<{ route: StorefrontRoute; result: LoadResult<StoreIdentity> } | null>(null);
  private focusResult = false;
  private initialNavigation = true;
  private returnCard?: string;
  protected returnCartLink?: string;
  protected returnCartChoices?: Record<string, string>;
  protected checkoutReturn?: 'checkout' | 'repair';
  private navigationFocusFrom: Element | null = null;

  protected readonly formatPrice = formatPrice;
  protected readonly stockLabel = stockLabel;

  protected readonly view = toSignal(this.router.events.pipe(
    tap((event) => {
      if (event instanceof NavigationStart) {
        this.navigationFocusFrom = document.activeElement;
        this.returnCard = event.navigationTrigger === 'popstate'
          ? event.restoredState?.['storefrontCard']
          : undefined;
        this.returnCartLink = event.navigationTrigger === 'popstate'
          ? event.restoredState?.['storefrontCartLink']
          : undefined;
        this.returnCartChoices = this.returnCartLink === 'detail'
          ? event.restoredState?.['storefrontCartChoices']
          : undefined;
      }
    }),
    filter((event): event is NavigationEnd => event instanceof NavigationEnd),
    switchMap((event): Observable<View> => {
      this.focusResult = !this.initialNavigation;
      const route = readStorefrontRoute(this.router, event.urlAfterRedirects);
      const returned = history.state?.['checkoutReturn'];
      this.checkoutReturn = route?.cart && (returned === 'checkout' || returned === 'repair') ? returned : undefined;
      if (!route) return of({ identity: loading, catalog: loading });
      if (route.atRoot) {
        this.openCatalog(route);
        return of({ route, identity: loading, catalog: loading });
      }
      return route.ambiguous ? this.readAmbiguousRoute(route) : combineLatest({
        route: of(route),
        identity: this.retryStore.pipe(startWith(undefined), switchMap(() => getIdentity(route.prefix))),
        catalog: this.readCatalog(route),
      });
    }),
  ), { initialValue: { route: { prefix: '', atRoot: true, query: '' }, identity: loading, catalog: loading } as View });

  protected readonly identity = computed(() => {
    const view = this.view();
    const checked = this.checkedIdentity();
    return checked && checked.route === view.route ? checked.result : view.identity;
  });
  protected readonly store = computed(() => {
    const { catalog, route } = this.view();
    const identity = this.identity();
    if (identity.status === 'ready' && (route?.productId !== undefined || catalog.status !== 'missing')) {
      return identity.data;
    }
    return null;
  });
  protected readonly failedLogo = signal<StoreIdentity | null>(null);
  protected readonly listPath = computed(() => (this.view().route?.prefix ?? '') + '/products');
  protected readonly cartPath = computed(() => (this.view().route?.prefix ?? '') + '/cart');
  protected readonly detail = computed(() => {
    const { catalog } = this.view();
    return this.store() && catalog.status === 'ready' && 'variants' in catalog.data ? catalog.data : null;
  });
  protected readonly list = computed(() => {
    const { catalog } = this.view();
    return this.store() && catalog.status === 'ready' && 'meta' in catalog.data ? catalog.data : null;
  });
  protected readonly heading = computed(() => {
    const { route, catalog } = this.view();
    const identity = this.identity();
    if (!route) return 'Halaman tidak ditemukan';
    if (route.orderId) return 'Pesanan';
    if (identity.status === 'loading' || route.atRoot) return 'Memuat toko…';
    if (identity.status === 'error') return 'Toko gagal dimuat';
    if (!this.store()) return 'Toko tidak tersedia';
    if (route.cart) return 'Keranjang';
    if (route.checkout) return 'Checkout sebagai tamu';
    if (route.productId === undefined) return 'Produk';
    if (catalog.status === 'loading') return 'Memuat produk…';
    if (catalog.status === 'missing') return 'Produk tidak tersedia';
    if (catalog.status === 'error') return 'Produk gagal dimuat';
    return this.detail()?.name ?? 'Produk';
  });

  constructor() {
    afterEveryRender(() => {
      const heading = this.heading();
      const store = this.store();
      const pageTitle = store ? `${heading} | ${store.name}` : heading;
      if (this.title.getTitle() !== pageTitle) this.title.setTitle(pageTitle);

      const { catalog, route } = this.view();
      const identity = this.identity();
      if (route?.atRoot || (route && identity.status === 'loading') ||
          (store && !route?.cart && !route?.checkout && !route?.orderId && catalog.status === 'loading')) return;
      const unavailable = !route || identity.status === 'missing' || catalog.status === 'missing';
      const shouldFocus = this.focusResult || (this.initialNavigation && unavailable);
      this.initialNavigation = false;
      this.focusResult = false;
      const main = this.main()?.nativeElement;
      if (!main || !shouldFocus || route?.orderId) return;
      const card = this.returnCard && Array.from(main.querySelectorAll<HTMLElement>('[data-product-card]'))
        .find((link) => link.dataset['productCard'] === this.returnCard);
      const cartLink = this.returnCartLink && Array.from(document.querySelectorAll<HTMLElement>('[data-cart-link]'))
        .find((link) => link.dataset['cartLink'] === this.returnCartLink);
      this.returnCard = undefined;
      if (card || cartLink || document.activeElement === document.body || document.activeElement === main ||
          document.activeElement === this.navigationFocusFrom) {
        (cartLink || card || main).focus();
      }
    });
  }

  protected pageLink(page: number) {
    const query = new URLSearchParams(this.view().route?.query);
    query.set('page', String(page));
    return this.router.parseUrl(this.listPath() + '?' + query);
  }

  protected rememberCard(event: MouseEvent, id: string): void {
    if (event.button === 0 && !event.ctrlKey && !event.shiftKey && !event.altKey && !event.metaKey) {
      history.replaceState({ ...history.state, storefrontCard: id, storefrontCartLink: undefined }, '');
    }
  }

  protected rememberCartLink(event: MouseEvent, link: string, choices?: Record<string, string>): void {
    if (event.button === 0 && !event.ctrlKey && !event.shiftKey && !event.altKey && !event.metaKey) {
      history.replaceState({
        ...history.state, storefrontCard: undefined, storefrontCartLink: link, storefrontCartChoices: choices,
      }, '');
    }
  }

  protected skipToContent(event: MouseEvent): void {
    event.preventDefault();
    this.main()?.nativeElement.focus();
  }

  protected async retry(kind: 'store' | 'products'): Promise<void> {
    this.focusResult = true;
    this.navigationFocusFrom = document.activeElement;
    if (kind === 'products') {
      this.retryCatalog.next(false);
      return;
    }
    const checked = this.checkedIdentity();
    if (checked && checked.route === this.view().route) {
      this.checkedIdentity.set({ route: checked.route, result: loading });
      const result = await firstValueFrom(getIdentity(checked.route.prefix).pipe(filter(({ status }) => status !== 'loading')));
      if (checked.route === this.view().route) this.checkedIdentity.set({ route: checked.route, result });
      return;
    }
    this.retryStore.next();
  }

  protected cartStoreIssue(route: StorefrontRoute, result: LoadResult<StoreIdentity>): void {
    if (route !== this.view().route) return;
    this.navigationFocusFrom = document.activeElement;
    this.focusResult = true;
    this.checkedIdentity.set({ route, result });
  }

  protected refreshDetail(route: StorefrontRoute): void {
    if (route === this.view().route) this.retryCatalog.next(true);
  }

  private readCatalog(route: StorefrontRoute): Observable<LoadResult<ProductDetail | ProductPage>> {
    if (route.cart || route.checkout || route.orderId) return of(loading);
    return this.retryCatalog.pipe(
      startWith(false),
      switchMap((background) => getProducts(route.prefix, route.productId, route.query).pipe(
        filter(({ status }) => !background || status !== 'loading'),
      )),
    );
  }

  private readAmbiguousRoute(route: StorefrontRoute) {
    const prefixed = {
      prefix: route.checkout ? '/checkout' : route.cart ? '/cart' : '/products',
      atRoot: route.productId === undefined,
      query: route.query,
    };
    return this.retryStore.pipe(
      startWith(undefined),
      switchMap(() => getIdentity('').pipe(
        switchMap((identity) => {
          // These paths can name a direct-host page or a store slug.
          // Only a definitive 404 allows the prefixed lookup.
          if (identity.status !== 'missing') return of({ route, identity });
          return getIdentity(prefixed.prefix).pipe(map((result) => ({ route: prefixed, identity: result })));
        }),
        switchMap(({ route: resolved, identity }) => {
          if (identity.status !== 'ready') {
            return of({ route: { ...resolved, atRoot: false }, identity, catalog: loading });
          }
          if (resolved.atRoot) {
            this.openCatalog(resolved);
            return of({ route: resolved, identity, catalog: loading });
          }
          return this.readCatalog(resolved).pipe(map((catalog) => ({ route: resolved, identity, catalog })));
        }),
      )),
    );
  }

  private openCatalog(route: StorefrontRoute): void {
    void this.router.navigateByUrl(route.prefix + '/products' + route.query, { replaceUrl: true });
  }
}
