import { Component, HostListener, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterOutlet } from '@angular/router';
import { PlatformAdminAccess } from '../core/platform-admin-access';
import { AccessRecovery } from '../../../../../shared/admin/access-recovery';
import { Icon } from '../../../../../shared/admin/icon';

const compactSidebar = signal(false);

@Component({
  selector: 'pa-shell',
  imports: [RouterLink, RouterOutlet, Icon, AccessRecovery],
  template: `
    @let available = access.hasSnapshot() && !access.passwordChangeRequired();
    <a [hidden]="!available" class="skip-link" href="#main-content" (click)="$event.preventDefault(); mainContent.focus()">Ke konten utama</a>
    <div [hidden]="!available" class="shell" [class.drawer-open]="drawerOpen" [class.compact]="compact() && !isMobile">
      @if (drawerOpen) { <button class="drawer-backdrop" tabindex="-1" aria-hidden="true" (click)="closeDrawer()"></button> }
      <aside id="platform-sidebar" class="sidebar" [attr.inert]="isMobile && !drawerOpen ? '' : null" [attr.role]="drawerOpen ? 'dialog' : 'complementary'" [attr.aria-modal]="drawerOpen ? 'true' : null" aria-label="Navigasi Admin Platform">
        <div class="brand-lockup"><span class="admin-monogram" aria-hidden="true">D</span><span class="brand-name"><strong>Dagantara</strong><small>Admin Platform</small></span>
          <button class="icon-button drawer-close" aria-label="Tutup menu" (click)="closeDrawer()"><app-icon name="close" /></button></div>
        <nav aria-label="Menu utama" [attr.inert]="offline() || retrying() ? '' : null" [attr.aria-disabled]="offline() || retrying() || null">
          @if (canSeeAccounts()) {
          <p class="nav-label">Operator &amp; akses</p>
          @if (access.hasNavigationPermission('users.read')) { <a aria-label="Operator" title="Operator" routerLink="/operators" [class.active]="sectionLabel() === 'Operator'" [attr.aria-current]="sectionLabel(true) === 'Operator' ? 'page' : null" (click)="closeDrawer(false)"><app-icon name="team" /><span class="link-label">Operator</span></a> }
          @if (canCreateOperator()) { <a aria-label="Buat operator" title="Buat operator" routerLink="/operators/new" [class.active]="sectionLabel() === 'Buat operator'" [attr.aria-current]="sectionLabel(true) === 'Buat operator' ? 'page' : null" (click)="closeDrawer(false)"><app-icon name="plus" /><span class="link-label">Buat operator</span></a> }
          @if (canSeeRoles()) { <a aria-label="Role" title="Role" routerLink="/roles" [class.active]="sectionLabel() === 'Role'" [attr.aria-current]="sectionLabel(true) === 'Role' ? 'page' : null" (click)="closeDrawer(false)"><app-icon name="shield" /><span class="link-label">Role</span></a> }
          }
          @if (access.hasNavigationPermission('tenants.provision')) { <p class="nav-label">Toko</p><a aria-label="Pengajuan toko" title="Pengajuan toko" routerLink="/pengajuan-toko" [class.active]="sectionLabel() === 'Pengajuan toko'" [attr.aria-current]="sectionLabel(true) === 'Pengajuan toko' ? 'page' : null" (click)="closeDrawer(false)"><app-icon name="store" /><span class="link-label">Pengajuan toko</span></a> }
          @if (access.hasNavigationPermission('tenants.read')) { @if (!access.hasNavigationPermission('tenants.provision')) { <p class="nav-label">Toko</p> } <a aria-label="Tenant" title="Tenant" routerLink="/tenants" [class.active]="sectionLabel() === 'Tenant'" [attr.aria-current]="sectionLabel(true) === 'Tenant' ? 'page' : null" (click)="closeDrawer(false)"><app-icon name="catalog" /><span class="link-label">Tenant</span></a> }
          @if (access.hasNavigationPermission('tenants.admins.password.reset')) { <p class="nav-label">Bantuan</p><a aria-label="Help Center" title="Help Center" routerLink="/help-center" [class.active]="sectionLabel() === 'Help Center'" [attr.aria-current]="sectionLabel(true) === 'Help Center' ? 'page' : null" (click)="closeDrawer(false)"><app-icon name="help" /><span class="link-label">Help Center</span></a> }
        </nav>
        <div class="sidebar-foot">
          <span class="avatar" aria-hidden="true">{{ initials() }}</span>
          <span class="account-name"><strong>{{ username() }}</strong><small>Operator platform</small></span>
          <button class="icon-button" aria-label="Keluar" title="Keluar" (click)="logout()"><app-icon name="exit" /></button>
        </div>
      </aside>
      <div class="workspace">
        <header class="topbar">
          <button class="icon-button menu-trigger" aria-controls="platform-sidebar"
            [attr.aria-expanded]="isMobile ? drawerOpen : !compact()" [attr.aria-label]="toggleLabel()" [title]="toggleLabel()"
            (click)="isMobile ? openDrawer() : toggleCompact()"><app-icon name="sidebar" /></button>
          <nav class="breadcrumb" aria-label="Breadcrumb"><app-icon name="platform" /><span>Platform</span><span class="crumb-separator" aria-hidden="true">/</span><span class="crumb-current">{{ sectionLabel() }}</span></nav>
        </header>
        <main #mainContent class="workspace-content" id="main-content" tabindex="-1" [attr.inert]="drawerOpen ? '' : null">
          @if (offline() || retrying()) {
            <admin-access-recovery [busy]="retrying()" (retry)="retryAccess()" />
          } @else {
            @if (access.permissionState() !== 'ready') { <p role="status">Memeriksa akses…</p> }
            <div [hidden]="access.permissionState() !== 'ready'">
              <span class="page-icon" aria-hidden="true"><app-icon [name]="sectionIcon()" /></span>
              <router-outlet (activate)="focusHeading()" />
            </div>
          }
        </main>
      </div>
    </div>
    @if (!available) {
      <main class="access-check" role="status">Memeriksa akses…</main>
    }
  `,
  styleUrl: './platform-shell.css',
})
export class PlatformShell {
  protected readonly access = inject(PlatformAdminAccess);
  protected readonly username = this.access.username;
  private readonly router = inject(Router);
  protected readonly retrying = signal(false);
  protected offline(): boolean { return this.access.permissionState() === 'unavailable'; }
  protected async retryAccess(): Promise<void> {
    if (this.retrying()) return;
    this.retrying.set(true);
    try {
      await this.router.navigateByUrl(this.access.retryUrl ?? this.router.url, { onSameUrlNavigation: 'reload' });
    } finally { this.retrying.set(false); }
  }

  protected readonly compact = compactSidebar;
  protected toggleCompact(): void { this.compact.update(value => !value); }
  protected toggleLabel(): string {
    return this.isMobile ? 'Buka menu' : this.compact() ? 'Lebarkan sidebar' : 'Ringkas sidebar';
  }
  protected sectionIcon() {
    switch (this.sectionLabel()) {
      case 'Tenant': return 'catalog';
      case 'Pengajuan toko': return 'store';
      case 'Role': return 'shield';
      case 'Help Center': return 'help';
      default: return 'team';
    }
  }
  protected drawerOpen = false;
  protected isMobile = window.matchMedia('(max-width: 760px)').matches;
  protected canCreateOperator(): boolean { return this.access.hasNavigationPermission('users.create') && this.access.hasNavigationPermission('users.role.assign'); }
  protected canSeeRoles(): boolean { return ['users.create', 'users.role.assign', 'roles.create', 'roles.permissions.update'].some(code => this.access.hasNavigationPermission(code)); }
  protected canSeeAccounts(): boolean { return this.access.hasNavigationPermission('users.read') || this.canCreateOperator() || this.canSeeRoles(); }
  protected sectionLabel(committed = false): string {
    const currentUrl = this.router.lastSuccessfulNavigation()?.finalUrl?.toString() ?? this.router.url;
    const selectedUrl = this.router.currentNavigation()?.initialUrl.toString() ?? this.access.retryUrl ?? currentUrl;
    const path = (committed ? currentUrl : selectedUrl).split(/[?#]/, 1)[0];
    if (path === '/denied') return 'Akses ditolak';
    if (path.startsWith('/help-center')) return 'Help Center';
    if (path.startsWith('/pengajuan-toko')) return 'Pengajuan toko';
    if (path.startsWith('/tenants')) return 'Tenant';
    if (path.startsWith('/roles')) return 'Role';
    if (path.endsWith('/new')) return 'Buat operator';
    return 'Operator';
  }

  protected focusHeading(): void {
    window.setTimeout(() => {
      const heading = document.querySelector<HTMLElement>('#main-content h1');
      if (heading) { heading.tabIndex = -1; heading.focus(); }
    }, 0);
  }

  protected initials(): string { return this.username().slice(0, 1).toLocaleUpperCase('id-ID'); }
  protected openDrawer(): void {
    this.drawerOpen = true;
    window.setTimeout(() => document.querySelector<HTMLButtonElement>('.drawer-close')?.focus(), 0);
  }
  protected logout(): void { this.access.clearSession(); window.location.assign('/login'); }
  protected closeDrawer(restoreFocus = true): void {
    const wasOpen = this.drawerOpen;
    this.drawerOpen = false;
    if (wasOpen && this.isMobile) window.setTimeout(() => {
      if (restoreFocus) document.querySelector<HTMLButtonElement>('.menu-trigger')?.focus();
      else document.querySelector<HTMLElement>('#main-content')?.focus();
    }, 0);
  }

  @HostListener('window:resize') onResize(): void {
    this.isMobile = window.matchMedia('(max-width: 760px)').matches;
    if (!this.isMobile) this.drawerOpen = false;
  }

  @HostListener('document:keydown', ['$event']) onDrawerKeydown(event: KeyboardEvent): void {
    if (!this.drawerOpen) return;
    if (event.key === 'Escape') { event.preventDefault(); this.closeDrawer(); return; }
    if (event.key !== 'Tab') return;
    const controls = [...document.querySelectorAll<HTMLElement>('.sidebar a[href]:not([inert] *), .sidebar button:not([disabled], [inert] *)')];
    if (controls.length < 2) return;
    const first = controls[0]; const last = controls[controls.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  }
}
