import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AccessFailure, PlatformAdminAccess } from '../../core/platform-admin-access';

@Component({
  standalone: true,
  template: `
    @if (inline) {
      <section><h1>Akses ditolak</h1><p role="alert">{{ deniedMessage() }}</p></section>
    } @else {
    <main class="message-page"><section class="message-card">
      @if (kind() === 'denied') {
        <div class="message-icon" aria-hidden="true">!</div><p class="eyebrow">Akses platform</p>
        <h1>Akses ditolak</h1>
        <p role="status">{{ deniedMessage() }}</p>
        <button class="primary-button" (click)="logout()">Kembali ke login</button>
      } @else {
        <div class="message-icon" aria-hidden="true">↻</div><p class="eyebrow">Akses platform</p>
        <h1>Akses belum dapat dimuat</h1>
        <p role="alert">{{ error() }}</p><p class="muted">Menu dan data operator tetap ditahan sampai izin terbaru berhasil diperiksa.</p>
        <button class="primary-button" [disabled]="busy()" (click)="retry()">{{ busy() ? 'Memeriksa…' : 'Coba lagi' }}</button>
        <button class="secondary-button" (click)="logout()">Keluar</button>
      }
    </section></main>
    }
  `,
  host: { '[class.inline]': 'inline' },
  styles: [`
    :host.inline{display:block;min-height:0;padding:0}:host{display:grid;min-height:100dvh;place-items:center;padding:24px;color:var(--pa-text);font:14px/1.5 system-ui,sans-serif}.message-card{box-sizing:border-box;width:min(100%,460px);padding:32px;border:1px solid var(--pa-border);border-radius:14px;background:var(--pa-surface);box-shadow:0 14px 42px var(--pa-shadow)}.message-icon{display:grid;width:38px;height:38px;place-items:center;border-radius:50%;background:var(--pa-danger-soft);color:var(--pa-danger);font-size:20px;font-weight:750}.eyebrow{margin:18px 0 6px;color:var(--pa-primary);font-size:12px;font-weight:700}h1{margin:0 0 9px;font-size:24px;letter-spacing:-.02em}.message-card>p:not(.eyebrow){color:var(--pa-muted)}.muted{font-size:13px}.primary-button,.secondary-button{display:block;width:100%;min-height:43px;margin-top:12px;padding:9px 13px;border:1px solid transparent;border-radius:8px;font:inherit;font-weight:700;cursor:pointer}.primary-button{background:var(--pa-primary);color:#fff}.secondary-button{border-color:var(--pa-border);background:transparent;color:var(--pa-text)}button:focus-visible{outline:2px solid var(--pa-focus);outline-offset:2px}
  `],
})
export class AccessMessagePage {
  protected readonly access = inject(PlatformAdminAccess);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  protected readonly inline = this.route.snapshot.data['inline'] === true;
  protected readonly kind = signal<'denied' | 'error'>(this.route.snapshot.data['kind'] === 'error' ? 'error' : 'denied');
  protected readonly error = signal('Izin sesi gagal dimuat. Periksa koneksi lalu coba lagi.');
  protected readonly busy = signal(false);
  protected deniedMessage(): string {
    if (this.route.snapshot.queryParamMap.get('scope') === 'tenants') return 'Anda tidak memiliki akses untuk melihat tenant.';
    return this.access.permissionState() === 'ready' ? 'Akun ini tidak memiliki izin untuk halaman tersebut.' : 'Sesi ini tidak berlaku untuk akses platform.';
  }

  protected async retry(): Promise<void> {
    this.busy.set(true);
    try {
      if (this.access.retryUrl) {
        await this.router.navigateByUrl(this.access.retryUrl);
        return;
      }
      await this.access.refresh();
      const destination = this.access.hasPermission('users.read') ? '/operators'
        : this.access.hasPermission('users.create') && this.access.hasPermission('users.role.assign') ? '/operators/new'
        : ['users.create', 'users.role.assign', 'roles.create', 'roles.permissions.update'].some(code => this.access.hasPermission(code)) ? '/roles'
        : this.access.hasPermission('tenants.admins.password.reset') ? '/help-center' : '';
      if (destination) await this.router.navigateByUrl(destination);
      else this.kind.set('denied');
    } catch (error) {
      if (error instanceof AccessFailure && error.status === 403) this.kind.set('denied');
      else if (!this.access.token()) await this.router.navigateByUrl('/login');
      else this.error.set('Izin sesi gagal dimuat. Periksa koneksi lalu coba lagi.');
    } finally { this.busy.set(false); }
  }

  protected logout(): void { this.access.clearSession(); void this.router.navigateByUrl('/login'); }
}
