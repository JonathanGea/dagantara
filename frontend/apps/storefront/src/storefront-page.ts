import { Component, ElementRef, afterEveryRender, computed, inject, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { NavigationEnd, NavigationStart, Router, RouterLink } from '@angular/router';
import { Observable, Subject, combineLatest, filter, map, of, startWith, switchMap, tap } from 'rxjs';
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
  imports: [RouterLink, ProductDetailView, ProductPhoto],
  templateUrl: './storefront-page.html',
})
export class StorefrontPage {
  private readonly router = inject(Router);
  private readonly title = inject(Title);
  private readonly main = viewChild<ElementRef<HTMLElement>>('main');
  private readonly retryStore = new Subject<void>();
  private readonly retryCatalog = new Subject<void>();
  private focusResult = false;
  private initialNavigation = true;
  private returnCard?: string;

  protected readonly formatPrice = formatPrice;
  protected readonly stockLabel = stockLabel;

  protected readonly view = toSignal(this.router.events.pipe(
    tap((event) => {
      if (event instanceof NavigationStart) {
        this.returnCard = event.navigationTrigger === 'popstate'
          ? event.restoredState?.['storefrontCard']
          : undefined;
      }
    }),
    filter((event): event is NavigationEnd => event instanceof NavigationEnd),
    switchMap((event): Observable<View> => {
      this.focusResult = !this.initialNavigation;
      const route = readStorefrontRoute(this.router, event.urlAfterRedirects);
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

  protected readonly store = computed(() => {
    const { identity, catalog, route } = this.view();
    if (identity.status === 'ready' && (route?.productId !== undefined || catalog.status !== 'missing')) {
      return identity.data;
    }
    return null;
  });
  protected readonly failedLogo = signal<StoreIdentity | null>(null);
  protected readonly listPath = computed(() => (this.view().route?.prefix ?? '') + '/products');
  protected readonly detail = computed(() => {
    const { catalog } = this.view();
    return this.store() && catalog.status === 'ready' && 'variants' in catalog.data ? catalog.data : null;
  });
  protected readonly list = computed(() => {
    const { catalog } = this.view();
    return this.store() && catalog.status === 'ready' && 'meta' in catalog.data ? catalog.data : null;
  });
  protected readonly heading = computed(() => {
    const { route, identity, catalog } = this.view();
    if (!route) return 'Halaman tidak ditemukan';
    if (identity.status === 'loading' || route.atRoot) return 'Memuat toko…';
    if (identity.status === 'error') return 'Toko gagal dimuat';
    if (!this.store()) return 'Toko tidak tersedia';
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

      const { identity, catalog, route } = this.view();
      if (route?.atRoot || (route && identity.status === 'loading') ||
          (store && catalog.status === 'loading')) return;
      const unavailable = !route || identity.status === 'missing' || catalog.status === 'missing';
      const shouldFocus = this.focusResult || (this.initialNavigation && unavailable);
      this.initialNavigation = false;
      this.focusResult = false;
      const main = this.main()?.nativeElement;
      if (!main || !shouldFocus) return;
      const card = this.returnCard && Array.from(main.querySelectorAll<HTMLElement>('[data-product-card]'))
        .find((link) => link.dataset['productCard'] === this.returnCard);
      this.returnCard = undefined;
      if (card || document.activeElement === document.body || document.activeElement === main) {
        (card || main).focus();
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
      history.replaceState({ ...history.state, storefrontCard: id }, '');
    }
  }

  protected skipToContent(event: MouseEvent): void {
    event.preventDefault();
    this.main()?.nativeElement.focus();
  }

  protected retry(kind: 'store' | 'products'): void {
    this.focusResult = true;
    (kind === 'store' ? this.retryStore : this.retryCatalog).next();
  }

  private readCatalog(route: StorefrontRoute) {
    return this.retryCatalog.pipe(
      startWith(undefined),
      switchMap(() => getProducts(route.prefix, route.productId, route.query)),
    );
  }

  private readAmbiguousRoute(route: StorefrontRoute) {
    const prefixed = { prefix: '/products', atRoot: route.productId === undefined, query: route.query };
    return this.retryStore.pipe(
      startWith(undefined),
      switchMap(() => getIdentity('').pipe(
        switchMap((identity) => {
          // The same path can be a direct-host catalog or the root of the slug "products".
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
