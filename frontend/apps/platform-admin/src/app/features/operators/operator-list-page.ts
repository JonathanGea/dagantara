import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AccessFailure, PlatformAdminAccess } from '../../core/platform-admin-access';
import { PlatformShell } from '../../layout/platform-shell';

interface Operator { id: string; username: string; roleId: string; roleCode: string; status: 'ACTIVE' | 'INACTIVE' | 'ARCHIVED'; initialPlatformAdmin: boolean; }
interface Pagination { page: number; size: number; totalElements: number; totalPages: number; first: boolean; last: boolean; }

@Component({
  standalone: true,
  imports: [PlatformShell, RouterLink],
  template: `
    <pa-shell [username]="access.username()">
      <section class="page-heading"><div><p class="eyebrow">Platform / Operator</p><h1>Operator platform</h1><p class="description">Akun internal Dagantara. Daftar ini hanya mencakup operator platform.</p></div></section>
      <section class="table-card" aria-labelledby="operators-title">
        <div class="card-heading"><div><h2 id="operators-title">Daftar operator</h2><p>{{ totalLabel() }}</p></div><button class="quiet-button" [disabled]="busy()" (click)="load(page())">Muat ulang</button></div>
        @if (busy() && !hasLoaded()) {
          <div class="loading" role="status" aria-label="Memuat operator"><span></span><span></span><span></span></div>
        } @else if (error()) {
          <div class="state-panel" role="alert"><strong>Daftar operator gagal dimuat</strong><p>{{ error() }}</p><button class="primary-button" [disabled]="busy()" (click)="load(page())">Coba lagi</button></div>
        } @else if (!operators().length) {
          <div class="state-panel"><strong>Belum ada operator di platform.</strong></div>
        } @else {
          <div class="table-region" role="region" aria-label="Daftar operator" tabindex="0">
            <table><caption class="sr-only">Daftar operator platform Dagantara</caption><thead><tr><th scope="col">Username</th><th scope="col">Role aktif</th><th scope="col">Status</th><th scope="col">Perlindungan</th><th scope="col">Aksi</th></tr></thead>
              <tbody>@for (operator of operators(); track operator.id) {
                <tr><td class="username">{{ operator.username }}</td><td><span class="role-pill">{{ operator.roleCode }}</span></td><td><span class="status" [class.status-inactive]="operator.status !== 'ACTIVE'">{{ statusLabel(operator.status) }}</span></td><td>{{ operator.initialPlatformAdmin ? 'Admin Platform pertama' : '—' }}</td><td><a class="detail-link" [routerLink]="['/operators', operator.id]">Detail <span aria-hidden="true">→</span></a></td></tr>
              }</tbody>
            </table>
          </div>
          <div class="pagination"><span>Halaman {{ page() + 1 }} dari {{ totalPages() }}</span><div><button class="quiet-button" [disabled]="page() <= 0 || busy()" (click)="load(page() - 1)">Sebelumnya</button><button class="quiet-button" [disabled]="pagination()?.last !== false || busy()" (click)="load(page() + 1)">Berikutnya</button></div></div>
        }
        @if (busy() && hasLoaded() && !error()) { <p class="updating" role="status">Memperbarui daftar operator…</p> }
        <p class="sr-only" role="status" aria-live="polite">{{ announcement() }}</p>
      </section>
    </pa-shell>
  `,
  styleUrl: './operator-pages.css',
})
export class OperatorListPage {
  protected readonly access = inject(PlatformAdminAccess);
  private readonly router = inject(Router);
  protected readonly operators = signal<Operator[]>([]);
  protected readonly pagination = signal<Pagination | null>(null);
  protected readonly page = signal(0);
  protected readonly busy = signal(false);
  protected readonly hasLoaded = signal(false);
  protected readonly error = signal('');
  protected readonly announcement = signal('');
  private requestNumber = 0;

  constructor() { void this.load(0); }

  protected totalPages(): number { return Math.max(1, this.pagination()?.totalPages ?? 1); }
  protected totalLabel(): string {
    const total = this.pagination()?.totalElements;
    return total === undefined ? 'Operator platform' : `${total} operator${total === 1 ? '' : ''}`;
  }
  protected statusLabel(status: Operator['status']): string { return status === 'ACTIVE' ? 'Aktif' : status === 'INACTIVE' ? 'Nonaktif' : 'Diarsipkan'; }

  protected async load(page: number): Promise<void> {
    const requestNumber = ++this.requestNumber;
    this.busy.set(true); this.error.set(''); this.page.set(Math.max(0, page));
    if (this.hasLoaded()) this.announcement.set('Memperbarui daftar operator.');
    try {
      const result = await this.access.request<Operator[]>(`users?page=${this.page()}&size=20`);
      if (requestNumber !== this.requestNumber) return;
      this.operators.set(result.data ?? []);
      this.pagination.set(result.meta ?? null);
      this.hasLoaded.set(true);
      this.announcement.set(`${result.meta?.totalElements ?? result.data.length} operator ditemukan.`);
    } catch (error) {
      if (requestNumber !== this.requestNumber) return;
      if (error instanceof AccessFailure && error.status === 403) {
        await this.refreshAfterDenial();
      } else if (error instanceof AccessFailure && error.status === 401) {
        this.operators.set([]); this.pagination.set(null); this.hasLoaded.set(false);
      } else {
        this.error.set(error instanceof Error && error.message === 'NETWORK' ? 'Tidak dapat menghubungi layanan. Coba lagi.' : 'Terjadi kendala saat mengambil daftar. Coba lagi.');
        this.announcement.set('Daftar operator gagal dimuat.');
      }
    } finally { if (requestNumber === this.requestNumber) this.busy.set(false); }
  }

  private async refreshAfterDenial(): Promise<void> {
    this.operators.set([]); this.pagination.set(null);
    try {
      await this.access.refresh();
      if (!this.access.hasPermission('users.read')) await this.router.navigateByUrl('/denied');
      else this.error.set('Akses ke daftar ditolak. Operasi tidak diulang.');
    } catch (error) {
      if (error instanceof AccessFailure && error.status === 403) await this.router.navigateByUrl('/denied');
      else if (this.access.token()) await this.router.navigateByUrl('/access-error');
    }
  }
}
