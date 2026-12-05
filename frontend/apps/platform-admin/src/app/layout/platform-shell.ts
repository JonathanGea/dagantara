import { Component, HostListener, input } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { PlatformAdminAccess } from '../core/platform-admin-access';
import { inject } from '@angular/core';

@Component({
  selector: 'pa-shell',
  imports: [RouterLink, RouterLinkActive],
  template: `
    @if (access.permissionState() === 'ready' && access.hasPermission('users.read')) {
    <div class="shell" [class.drawer-open]="drawerOpen">
      @if (drawerOpen) { <button class="drawer-backdrop" tabindex="-1" aria-hidden="true" (click)="closeDrawer()"></button> }
      <aside class="sidebar" [attr.inert]="isMobile && !drawerOpen ? '' : null" [attr.role]="drawerOpen ? 'dialog' : 'complementary'" [attr.aria-modal]="drawerOpen ? 'true' : null" aria-label="Navigasi Admin Platform">
        <div class="brand-lockup"><span class="brand-mark" aria-hidden="true">D</span><span><strong>Dagantara</strong><small>Admin Platform</small></span>
          <button class="icon-button drawer-close" aria-label="Tutup menu" (click)="closeDrawer()">×</button></div>
        <nav aria-label="Menu utama">
          <p class="nav-label">OPERATOR &amp; AKSES</p>
          <a routerLink="/operators" routerLinkActive="active" ariaCurrentWhenActive="page" (click)="closeDrawer(false)"><span class="nav-icon" aria-hidden="true">◫</span>Operator</a>
        </nav>
        <div class="sidebar-foot"><span class="platform-dot"></span>Area platform</div>
      </aside>
      <div class="workspace">
        <header class="topbar">
          <button class="icon-button menu-trigger" aria-label="Buka menu" (click)="openDrawer()">☰</button>
          <div class="breadcrumb"><span>Platform</span><span class="crumb-separator" aria-hidden="true">/</span><span class="crumb-current">Operator</span></div>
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
export class PlatformShell {
  readonly username = input.required<string>();
  protected readonly access = inject(PlatformAdminAccess);
  protected drawerOpen = false;
  protected isMobile = window.matchMedia('(max-width: 760px)').matches;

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
