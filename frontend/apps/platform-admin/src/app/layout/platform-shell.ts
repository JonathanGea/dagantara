import { AfterViewInit, Component, HostListener, input } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { PlatformAdminAccess } from '../core/platform-admin-access';
import { inject } from '@angular/core';

@Component({
  selector: 'pa-shell',
  imports: [RouterLink, RouterLinkActive],
  template: `
    @if (access.permissionState() === 'ready' && !access.passwordChangeRequired()) {
    <div class="shell" [class.drawer-open]="drawerOpen">
      @if (drawerOpen) { <button class="drawer-backdrop" tabindex="-1" aria-hidden="true" (click)="closeDrawer()"></button> }
      <aside class="sidebar" [attr.inert]="isMobile && !drawerOpen ? '' : null" [attr.role]="drawerOpen ? 'dialog' : 'complementary'" [attr.aria-modal]="drawerOpen ? 'true' : null" aria-label="Navigasi Admin Platform">
        <div class="brand-lockup"><span class="brand-mark" aria-hidden="true">D</span><span><strong>Dagantara</strong><small>Admin Platform</small></span>
          <button class="icon-button drawer-close" aria-label="Tutup menu" (click)="closeDrawer()">×</button></div>
        <nav aria-label="Menu utama">
          @if (canSeeAccounts()) {
          <p class="nav-label">OPERATOR &amp; AKSES</p>
          @if (access.hasPermission('users.read')) { <a routerLink="/operators" routerLinkActive="active" ariaCurrentWhenActive="page" (click)="closeDrawer(false)"><span class="nav-icon" aria-hidden="true">◫</span>Operator</a> }
          @if (canCreateOperator()) { <a routerLink="/operators/new" routerLinkActive="active" ariaCurrentWhenActive="page" (click)="closeDrawer(false)"><span class="nav-icon" aria-hidden="true">＋</span>Buat operator</a> }
          @if (canSeeRoles()) { <a routerLink="/roles" routerLinkActive="active" ariaCurrentWhenActive="page" (click)="closeDrawer(false)"><span class="nav-icon" aria-hidden="true">◇</span>Role</a> }
          }
          @if (access.hasPermission('tenants.provision')) { <p class="nav-label">TOKO</p><a routerLink="/pengajuan-toko" routerLinkActive="active" ariaCurrentWhenActive="page" (click)="closeDrawer(false)"><span class="nav-icon" aria-hidden="true">▣</span>Pengajuan toko</a> }
          @if (access.hasPermission('tenants.read')) { @if (!access.hasPermission('tenants.provision')) { <p class="nav-label">TOKO</p> } <a routerLink="/tenants" routerLinkActive="active" ariaCurrentWhenActive="page" (click)="closeDrawer(false)"><span class="nav-icon" aria-hidden="true">▤</span>Tenant</a> }
          @if (access.hasPermission('tenants.admins.password.reset')) { <p class="nav-label">BANTUAN</p><a routerLink="/help-center" routerLinkActive="active" ariaCurrentWhenActive="page" (click)="closeDrawer(false)"><span class="nav-icon" aria-hidden="true">⌕</span>Help Center</a> }
        </nav>
        <div class="sidebar-foot"><span class="platform-dot"></span>Area platform</div>
      </aside>
      <div class="workspace">
        <header class="topbar">
          <button class="icon-button menu-trigger" aria-label="Buka menu" (click)="openDrawer()">☰</button>
          <div class="breadcrumb"><span>Platform</span><span class="crumb-separator" aria-hidden="true">/</span><span class="crumb-current">{{ sectionLabel() }}</span></div>
          <div class="account-menu"><span class="avatar" aria-hidden="true">{{ initials() }}</span><span class="account-name">{{ username() }}<small>Operator platform</small></span><button class="text-link" (click)="logout()">Keluar</button></div>
        </header>
        <main class="workspace-content" id="main-content" tabindex="-1" [attr.inert]="drawerOpen ? '' : null"><ng-content /></main>
      </div>
    </div>
    } @else {
      <main class="access-check" role="status">Memeriksa akses…</main>
    }
  `,
  styleUrl: './platform-shell.css',
})
export class PlatformShell implements AfterViewInit {
  readonly username = input.required<string>();
  protected readonly access = inject(PlatformAdminAccess);
  private readonly router = inject(Router);
  protected drawerOpen = false;
  protected isMobile = window.matchMedia('(max-width: 760px)').matches;
  protected canCreateOperator(): boolean { return this.access.hasPermission('users.create') && this.access.hasPermission('users.role.assign'); }
  protected canSeeRoles(): boolean { return ['users.create', 'users.role.assign', 'roles.create', 'roles.permissions.update'].some(code => this.access.hasPermission(code)); }
  protected canSeeAccounts(): boolean { return this.access.hasPermission('users.read') || this.canCreateOperator() || this.canSeeRoles(); }
  protected sectionLabel(): string {
    const path = this.router.url.split(/[?#]/, 1)[0];
    if (path.startsWith('/help-center')) return 'Help Center';
    if (path.startsWith('/pengajuan-toko')) return 'Pengajuan toko';
    if (path.startsWith('/tenants')) return 'Tenant';
    if (path.startsWith('/roles')) return 'Role';
    if (path.endsWith('/new')) return 'Buat operator';
    return 'Operator';
  }

  ngAfterViewInit(): void {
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

  @HostListener('window:resize') onResize(): void { this.isMobile = window.matchMedia('(max-width: 760px)').matches; }

  @HostListener('document:keydown', ['$event']) onDrawerKeydown(event: KeyboardEvent): void {
    if (!this.drawerOpen) return;
    if (event.key === 'Escape') { event.preventDefault(); this.closeDrawer(); return; }
    if (event.key !== 'Tab') return;
    const controls = [...document.querySelectorAll<HTMLElement>('.sidebar a[href], .sidebar button:not([disabled])')];
    if (controls.length < 2) return;
    const first = controls[0]; const last = controls[controls.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  }
}
