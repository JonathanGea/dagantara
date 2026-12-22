import { DOCUMENT, NgTemplateOutlet } from '@angular/common';
import { Component, ElementRef, Injector, Input, afterNextRender, computed, effect, inject, input, output, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { filter, fromEvent } from 'rxjs';
import type { PreviewProduct } from '../features/product-management/product-preview';
import { AccessRecovery } from '../../../../../shared/admin/access-recovery';
import { Icon } from '../../../../../shared/admin/icon';
import { navigation, ordersPage, productsPage, settingsPage, NavigationPage } from './navigation';
import { TenantAdminAccess } from '../core/tenant-admin-access';

interface PageContext {
  page: NavigationPage;
  group?: string;
  product?: PreviewProduct;
  detail?: boolean;
}

const sidebarPreference = 'dagantara.tenant-admin.sidebar';
const themePreference = 'dagantara.tenant-admin.theme';
type ThemeMode = 'light' | 'dark' | 'system';

const searchablePages = [
  ...navigation.flatMap((group) => group.pages.map((page) => ({ ...page, group: group.label }))),
  { ...ordersPage, group: '' },
  { ...settingsPage, group: '' },
];

@Component({
  selector: 'app-layout',
  imports: [NgTemplateOutlet, RouterLink, RouterOutlet, Icon, AccessRecovery],
  templateUrl: './app-layout.html',
  styleUrl: './app-layout.css',
  host: {
    '(document:click)': 'closeOnOutsideClick($event)',
    '(document:keydown.escape)': 'closePopover(true)',
  },
})
export class AppLayout {
  @Input() storeName = 'Toko';
  @Input() accountName = 'Pengguna';
  private readonly router = inject(Router);
  protected readonly sessionAccess = inject(TenantAdminAccess);
  private readonly document = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  private readonly browser = this.document.defaultView!;
  private readonly mobileQuery = this.browser.matchMedia('(max-width: 760px)');
  private readonly systemThemeQuery = this.browser.matchMedia('(prefers-color-scheme: dark)');
  private readonly systemDark = signal(this.systemThemeQuery.matches);
  private readonly drawer = viewChild<ElementRef<HTMLDialogElement>>('mobileDrawer');
  private readonly sidebarToggle = viewChild<ElementRef<HTMLButtonElement>>('sidebarToggle');
  private readonly orderAccessMessage = viewChild<ElementRef<HTMLElement>>('orderAccessMessage');
  private popoverTrigger?: HTMLButtonElement;

  readonly verifiedUrl = input.required<string>();
  protected canKeepPage(): boolean {
    return this.sessionAccess.permissionState() === 'ready' || this.verifiedUrl() === this.router.url;
  }
  readonly retryAccess = output<void>();
  readonly retrying = input(false);
  protected readonly offline = computed(() => this.sessionAccess.permissionState() === 'unavailable');
  protected readonly navigation = navigation;
  protected readonly visibleNavigation = computed(() =>
    [navigation[0], navigation[1], { label: ordersPage.label, icon: 'inventory' as const, pages: [ordersPage] }, navigation[2]]
      .map((group) => ({ ...group, pages: group.pages.filter((page) => this.hasPageAccess(page.path)) }))
      .filter((group) => group.pages.length > 0),
  );
  protected readonly productsPage = productsPage;
  protected readonly ordersPage = ordersPage;
  protected readonly settingsPage = settingsPage;
  protected readonly theme = signal(this.readThemePreference());
  protected readonly darkTheme = computed(() =>
    this.theme() === 'system' ? this.systemDark() : this.theme() === 'dark',
  );
  protected readonly isMobile = signal(this.mobileQuery.matches);
  protected readonly compact = signal(this.readCompactPreference());
  protected readonly mobileOpen = signal(false);
  protected readonly openGroups = signal<ReadonlySet<string>>(new Set());
  protected readonly popover = signal<string | undefined>(undefined);
  protected readonly active = signal<PageContext | undefined>(undefined);
  protected readonly adminBasePath = signal('/admin');
  protected readonly menuSearch = signal('');
  protected readonly menuQuery = computed(() => this.menuSearch().trim().toLowerCase());
  protected readonly menuResults = computed(() =>
    searchablePages.filter((page) => this.hasPageAccess(page.path) && `${page.label} ${page.group}`.toLowerCase().includes(this.menuQuery())),
  );
  protected readonly title = computed(() => this.active()?.detail ? 'Detail pesanan' : this.active()?.product?.name ?? this.active()?.page.label ?? '');
  protected readonly pageIcon = computed(() =>
    this.active()?.page.path === ordersPage.path ? 'inventory' : navigation.find((group) => group.label === this.active()?.group)?.icon ?? 'settings',
  );
  protected readonly sidebarLabel = computed(() =>
    this.compact() ? 'Lebarkan sidebar' : 'Ringkas sidebar',
  );

  constructor() {
    this.document.documentElement.dataset['theme'] = this.theme();
    this.syncPage();
    effect(() => {
      const state = this.sessionAccess.permissionState();
      if (this.active()?.page.path !== ordersPage.path || state === 'unknown') return;
      if (state === 'ready' && this.sessionAccess.hasPermission('orders.read')) return;
      const focused = this.document.activeElement;
      afterNextRender(() => {
        if (this.document.activeElement === this.document.body || this.document.activeElement === focused && focused?.closest('[data-orders], [data-orders-menu]')) {
          this.orderAccessMessage()?.nativeElement.focus();
        }
      }, { injector: this.injector });
    });
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      takeUntilDestroyed(),
    ).subscribe(() => this.syncPage());
    fromEvent<MediaQueryListEvent>(this.systemThemeQuery, 'change').pipe(takeUntilDestroyed()).subscribe(({ matches }) => {
      this.systemDark.set(matches);
    });
    fromEvent<MediaQueryListEvent>(this.mobileQuery, 'change').pipe(takeUntilDestroyed()).subscribe(({ matches }) => {
      this.isMobile.set(matches);
      this.mobileOpen.set(false);
      this.menuSearch.set('');
      this.closePopover();
      this.openActiveGroup();
    });
  }

  protected toggleTheme(): void {
    this.setTheme(this.darkTheme() ? 'light' : 'dark');
  }

  protected followSystemTheme(): void {
    this.setTheme('system');
    this.closePopover(true);
  }

  protected toggleSidebar(): void {
    this.closePopover();
    if (this.isMobile()) {
      const drawer = this.drawer()?.nativeElement;
      this.sidebarToggle()?.nativeElement.focus({ preventScroll: true });
      drawer?.showModal();
      this.mobileOpen.set(drawer?.open ?? false);
      return;
    }

    const compact = !this.compact();
    this.compact.set(compact);
    this.menuSearch.set('');
    if (!compact) this.openActiveGroup();
    try {
      this.browser.localStorage.setItem(sidebarPreference, compact ? 'compact' : 'expanded');
    } catch {
      // The layout still works when storage is unavailable.
    }
  }

  protected closeDrawer(): void {
    this.drawer()?.nativeElement.close();
    this.onDrawerClosed();
  }

  protected onDrawerClosed(): void {
    if (this.drawer()?.nativeElement.open) return;
    this.mobileOpen.set(false);
    this.menuSearch.set('');
    this.closePopover();
  }

  protected closeOnBackdrop(event: MouseEvent): void {
    if (event.target === this.drawer()?.nativeElement) this.closeDrawer();
  }

  protected toggleGroup(group: string, mode: string, event: MouseEvent): void {
    if (mode === 'compact') {
      this.togglePopover(group, event);
      return;
    }

    this.closePopover();
    this.openGroups.update((groups) => {
      const updated = new Set(groups);
      if (updated.has(group)) updated.delete(group);
      else updated.add(group);
      return updated;
    });
  }

  protected togglePopover(id: string, event: MouseEvent): void {
    if (this.popover() === id) {
      this.closePopover();
      return;
    }
    this.popoverTrigger = event.currentTarget as HTMLButtonElement;
    this.popover.set(id);
  }

  protected closePopover(restoreFocus = false): void {
    if (restoreFocus) this.popoverTrigger?.focus();
    this.popoverTrigger = undefined;
    this.popover.set(undefined);
  }

  protected closeOnOutsideClick(event: MouseEvent): void {
    if (event.target instanceof Element && !event.target.closest('[data-layout-popover]')) {
      this.closePopover();
    }
  }

  protected selectPage(): void {
    this.menuSearch.set('');
    this.closePopover(true);
    if (this.mobileOpen()) this.closeDrawer();
  }

  protected routeTo(path: string): string {
    return `${this.adminBasePath()}/${path}`;
  }

  protected accountInitials(): string {
    return this.accountName.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toLocaleUpperCase() ?? '').join('') || 'U';
  }

  protected hasPageAccess(path: string): boolean {
    if (path === ordersPage.path) return this.sessionAccess.hasNavigationPermission('orders.read');
    if (path.startsWith('katalog/')) return this.sessionAccess.hasNavigationPermission('catalog.read');
    if (path.startsWith('inventaris/')) return this.sessionAccess.hasNavigationPermission(path === 'inventaris/terima-barang' ? 'inventory.receive' : 'inventory.read');
    if (path === 'tim-akses/staf') return this.sessionAccess.hasNavigationPermission('users.read') || (this.sessionAccess.hasNavigationPermission('users.create') && this.sessionAccess.hasNavigationPermission('users.role.assign'));
    if (path === 'tim-akses/role') return this.sessionAccess.hasNavigationPermission('users.role.assign') || this.sessionAccess.hasNavigationPermission('roles.create') || this.sessionAccess.hasNavigationPermission('roles.permissions.update');
    return path === settingsPage.path && this.sessionAccess.hasNavigationPermission('store_settings.manage');
  }

  protected showGroup(group: string, mode: string): boolean {
    return mode === 'compact' ? this.popover() === group : this.openGroups().has(group);
  }

  private syncPage(): void {
    let route = this.router.routerState.snapshot.root;
    let page: PageContext | undefined;
    let shopSlug: string | null = null;
    while (route) {
      const data = route.data as PageContext | undefined;
      if (data?.page) page = data;
      shopSlug ??= route.paramMap.get('shopSlug');
      const primaryChild = route.children.find((child) => child.outlet === 'primary');
      if (!primaryChild) break;
      route = primaryChild;
    }
    this.active.set(page);
    this.adminBasePath.set(shopSlug ? `/${encodeURIComponent(shopSlug)}/admin` : '/admin');
    this.openActiveGroup();
    this.selectPage();
  }

  private openActiveGroup(): void {
    const group = this.active()?.group;
    if (group) this.openGroups.update((groups) => new Set([...groups, group]));
  }

  private readCompactPreference(): boolean {
    try {
      return this.browser.localStorage.getItem(sidebarPreference) === 'compact';
    } catch {
      return false;
    }
  }

  private readThemePreference(): ThemeMode {
    try {
      const saved = this.browser.localStorage.getItem(themePreference);
      return saved === 'light' || saved === 'dark' ? saved : 'system';
    } catch {
      return 'system';
    }
  }

  private setTheme(theme: ThemeMode): void {
    this.document.documentElement.dataset['theme'] = theme;
    this.theme.set(theme);
    try {
      this.browser.localStorage.setItem(themePreference, theme);
    } catch {
      // The theme still applies when storage is unavailable.
    }
  }
}
