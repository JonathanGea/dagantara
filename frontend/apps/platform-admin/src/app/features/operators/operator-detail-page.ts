import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AccessFailure, PlatformAdminAccess } from '../../core/platform-admin-access';
import { PlatformShell } from '../../layout/platform-shell';
import { Operator } from './operator-types';
import { OperatorAccountActions } from '../accounts/operator-account-actions';

@Component({
  standalone: true,
  imports: [PlatformShell, RouterLink, OperatorAccountActions],
  template: `
    <pa-shell [username]="access.username()">
      <a class="back-link" routerLink="/operators"><span aria-hidden="true">←</span> Kembali ke operator</a>
      @if (busy()) { <div class="detail-loading" role="status">Memuat detail operator…</div> }
      @else if (notFound()) { <section class="state-panel"><p class="eyebrow">Platform / Operator</p><h1>Operator tidak ditemukan</h1><p>Periksa kembali tautan atau kembali ke daftar operator.</p><a class="primary-link" routerLink="/operators">Kembali ke daftar</a></section> }
      @else if (error()) { <section class="state-panel" role="alert"><h1>Detail operator gagal dimuat</h1><p>{{ error() }}</p><button class="primary-button" (click)="load()">Coba lagi</button></section> }
      @else if (operator(); as operator) {
        <p class="eyebrow">Platform / Operator / {{ operator.username }}</p><h1 class="detail-title">{{ operator.username }}</h1>
        <p class="description">Detail akun operator dalam cakupan platform.</p>
        <section class="detail-card" aria-labelledby="summary-title"><div class="detail-card-heading"><div><p class="eyebrow">Ringkasan akun</p><h2 id="summary-title">Informasi operator</h2></div><span class="status" [class.status-inactive]="operator.status !== 'ACTIVE'">{{ statusLabel(operator.status) }}</span></div>
          <dl><div><dt>Username</dt><dd>{{ operator.username }}</dd></div><div><dt>Role aktif</dt><dd><span class="role-pill">{{ operator.roleCode }}</span></dd></div><div><dt>Status</dt><dd>{{ statusLabel(operator.status) }}</dd></div><div><dt>Perlindungan</dt><dd>{{ operator.initialPlatformAdmin ? 'Admin Platform pertama' : 'Tidak ada perlindungan khusus' }}</dd></div></dl>
          @if (operator.initialPlatformAdmin) { <aside class="protection-note"><strong>Akun Admin Platform pertama dilindungi.</strong><span>Perubahan role, reset password, penonaktifan, dan pengarsipan tidak tersedia melalui pengelolaan operator biasa.</span></aside> }
        </section>
        <operator-account-actions [operator]="operator" (changed)="load()" />
      }
    </pa-shell>
  `,
  styleUrl: './operator-pages.css',
})
export class OperatorDetailPage {
  protected readonly access = inject(PlatformAdminAccess);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  protected readonly operator = signal<Operator | null>(null);
  protected readonly busy = signal(true);
  protected readonly error = signal('');
  protected readonly notFound = signal(false);

  constructor() { void this.load(); }

  protected statusLabel(status: Operator['status']): string { return status === 'ACTIVE' ? 'Aktif' : status === 'INACTIVE' ? 'Nonaktif' : 'Diarsipkan'; }

  protected async load(): Promise<void> {
    this.busy.set(true); this.error.set(''); this.notFound.set(false); this.operator.set(null);
    try {
      const id = this.route.snapshot.paramMap.get('userId');
      if (!id) { this.notFound.set(true); return; }
      const result = await this.access.request<Operator>(`users/${encodeURIComponent(id)}`);
      this.operator.set(result.data);
    } catch (error) {
      if (error instanceof AccessFailure && error.status === 403) await this.refreshAfterDenial();
      else if (error instanceof AccessFailure && error.status === 404) this.notFound.set(true);
      else if (error instanceof AccessFailure && error.status === 401) this.operator.set(null);
      else this.error.set(error instanceof Error && error.message === 'NETWORK' ? 'Tidak dapat menghubungi layanan. Coba lagi.' : 'Terjadi kendala saat mengambil detail operator.');
    } finally { this.busy.set(false); }
  }

  private async refreshAfterDenial(): Promise<void> {
    this.operator.set(null);
    try {
      await this.access.refresh();
      if (!this.access.hasPermission('users.read')) await this.router.navigateByUrl('/denied');
      else this.error.set('Akses ke detail ditolak. Operasi tidak diulang.');
    } catch (error) {
      if (error instanceof AccessFailure && error.status === 403) await this.router.navigateByUrl('/denied');
      else if (this.access.token()) await this.router.navigateByUrl('/access-error');
    }
  }
}
