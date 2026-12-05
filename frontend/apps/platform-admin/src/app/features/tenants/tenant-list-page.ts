import { Component, ElementRef, inject, signal, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { AccessFailure, PlatformAdminAccess } from '../../core/platform-admin-access';
import { PlatformShell } from '../../layout/platform-shell';

interface Tenant { id: string; name: string; storeAddress: string; status: 'ACTIVE' | 'INACTIVE'; }
interface Pagination { page: number; size: number; totalElements: number; totalPages: number; first: boolean; last: boolean; }

@Component({
  standalone: true,
  imports: [PlatformShell],
  template: `
    <pa-shell [username]="access.username()">
      <section class="page-heading"><div><p class="eyebrow">Platform / Tenant</p><h1>Tenant</h1><p class="description">Toko yang telah diprovisioning di Dagantara</p></div></section>
      <section class="table-card" aria-labelledby="tenants-title">
        <div class="card-heading"><div><h2 id="tenants-title">Daftar tenant</h2><p>{{ totalLabel() }}</p></div></div>
        @if (busy() && !hasLoaded()) { <div class="loading" role="status" aria-label="Memuat tenant"><span></span><span></span><span></span></div> }
        @else if (error()) { <div class="state-panel" role="alert"><strong>{{ error() }}</strong><p>{{ errorDetail() }}</p><button class="primary-button" [disabled]="busy()" (click)="load(page())">Coba lagi</button></div> }
        @else if (!tenants().length) { <div class="state-panel"><strong>Belum ada tenant yang diprovisioning.</strong></div> }
        @else {
          <div class="table-region" role="region" aria-label="Daftar tenant" tabindex="0"><table><caption class="sr-only">Daftar tenant yang telah diprovisioning</caption>
            <thead><tr><th scope="col">ID</th><th scope="col">Nama toko</th><th scope="col">Alamat toko</th><th scope="col">Status</th><th scope="col">Aksi</th></tr></thead>
            <tbody>@for (tenant of tenants(); track tenant.id) { <tr>
              <td class="tenant-id">{{ tenant.id }}</td><td class="tenant-name">{{ tenant.name }}</td><td>{{ tenant.storeAddress }}</td>
              <td><span class="status" [class.status-inactive]="tenant.status === 'INACTIVE'">{{ tenant.status === 'ACTIVE' ? 'Aktif' : 'Nonaktif' }}</span></td>
              <td>@if (tenant.status === 'ACTIVE' && access.hasPermission('tenants.deactivate')) { <button class="action-button" [disabled]="busy()" (click)="openConfirm(tenant, $event)">Nonaktifkan</button> }
                @else if (tenant.status === 'INACTIVE' && access.hasPermission('tenants.activate')) { <button class="action-button" [disabled]="busy()" (click)="openConfirm(tenant, $event)">Aktifkan kembali</button> }
                @else { <span aria-label="Tidak ada aksi yang diizinkan">—</span> }</td>
            </tr> }</tbody>
          </table></div>
          <div class="pagination"><span>Halaman {{ page() + 1 }} dari {{ totalPages() }} · {{ pagination()?.totalElements ?? tenants().length }} tenant</span><div><button class="quiet-button" [disabled]="page() <= 0 || busy()" (click)="load(page() - 1)">Sebelumnya</button><button class="quiet-button" [disabled]="pagination()?.last !== false || busy()" (click)="load(page() + 1)">Berikutnya</button></div></div>
        }
        @if (busy() && hasLoaded() && !error()) { <p class="updating" role="status">Memperbarui daftar tenant…</p> }
        <p class="sr-only" role="status" aria-live="polite">{{ announcement() }}</p>
      </section>
      <dialog #confirmDialog class="confirm-dialog" aria-labelledby="confirm-title" (cancel)="onCancel($event)">
        @if (selected(); as tenant) { <div class="dialog-content"><p class="eyebrow">Konfirmasi perubahan status</p><h2 id="confirm-title">{{ tenant.status === 'ACTIVE' ? 'Nonaktifkan tenant?' : 'Aktifkan kembali tenant?' }}</h2>
          <dl><div><dt>Nama toko</dt><dd>{{ tenant.name }}</dd></div><div><dt>ID</dt><dd>{{ tenant.id }}</dd></div><div><dt>Alamat toko</dt><dd>{{ tenant.storeAddress }}</dd></div><div><dt>Status saat ini</dt><dd>{{ tenant.status === 'ACTIVE' ? 'Aktif' : 'Nonaktif' }}</dd></div></dl>
          <p>{{ tenant.status === 'ACTIVE' ? 'Storefront dan akses internal tenant akan berhenti, sesi internal aktif dicabut, sementara alamat dan data toko tetap disimpan.' : 'Storefront kembali tersedia pada alamat yang sama. Sesi lama tetap tidak berlaku; akun internal yang masih memenuhi syarat perlu login ulang.' }}</p>
          @if (actionError()) { <p class="action-error" role="alert">{{ actionError() }}</p> }
          <div class="dialog-actions"><button class="quiet-button" [disabled]="busy()" (click)="closeConfirm()">Batal</button>@if (canPerformAction(tenant)) { <button class="primary-button" [disabled]="busy()" (click)="confirmAction()">{{ busy() ? 'Menyimpan…' : tenant.status === 'ACTIVE' ? 'Nonaktifkan' : 'Aktifkan kembali' }}</button> }</div>
        </div> }
      </dialog>
    </pa-shell>`,
  styleUrl: './tenant-list-page.css',
})
export class TenantListPage {
  protected readonly access = inject(PlatformAdminAccess);
  private readonly router = inject(Router);
  private readonly dialog = viewChild<ElementRef<HTMLDialogElement>>('confirmDialog');
  protected readonly tenants = signal<Tenant[]>([]);
  protected readonly pagination = signal<Pagination | null>(null);
  protected readonly page = signal(0);
  protected readonly busy = signal(false);
  protected readonly hasLoaded = signal(false);
  protected readonly error = signal('');
  protected readonly errorDetail = signal('');
  protected readonly actionError = signal('');
  protected readonly announcement = signal('');
  protected readonly selected = signal<Tenant | null>(null);
  private trigger: HTMLElement | null = null;
  private requestNumber = 0;

  constructor() { void this.load(0); }
  protected totalPages(): number { return Math.max(1, this.pagination()?.totalPages ?? 1); }
  protected totalLabel(): string { const total = this.pagination()?.totalElements; return total === undefined ? 'Toko yang telah diprovisioning' : `${total} tenant`; }
  protected canPerformAction(tenant: Tenant): boolean { return tenant.status === 'ACTIVE' ? this.access.hasPermission('tenants.deactivate') : this.access.hasPermission('tenants.activate'); }

  protected async load(page: number): Promise<void> {
    const request = ++this.requestNumber; this.page.set(Math.max(0, page)); this.busy.set(true); this.error.set(''); this.errorDetail.set('');
    try {
      const result = await this.access.request<Tenant[]>(`tenants?page=${this.page()}&size=20`);
      if (request !== this.requestNumber) return;
      this.tenants.set(result.data ?? []); this.pagination.set(result.meta ?? null); this.hasLoaded.set(true);
      this.announcement.set(`${result.meta?.totalElements ?? result.data.length} tenant ditemukan.`);
    } catch (e) {
      if (request !== this.requestNumber) return;
      if (e instanceof AccessFailure && e.status === 403) await this.refreshAfterDenial();
      else if (e instanceof AccessFailure && e.status === 401) { this.tenants.set([]); this.pagination.set(null); this.hasLoaded.set(false); }
      else { this.error.set('Daftar tenant gagal dimuat'); this.errorDetail.set('Periksa koneksi lalu coba lagi.'); this.announcement.set('Daftar tenant gagal dimuat.'); }
    } finally { if (request === this.requestNumber) this.busy.set(false); }
  }

  protected openConfirm(tenant: Tenant, event: Event): void {
    this.trigger = event.currentTarget as HTMLElement; this.selected.set(tenant); this.actionError.set('');
    this.dialog()?.nativeElement.showModal();
    window.setTimeout(() => this.dialog()?.nativeElement.querySelector<HTMLButtonElement>('.dialog-actions .quiet-button')?.focus(), 0);
  }
  protected closeConfirm(): void { if (this.busy()) return; this.dialog()?.nativeElement.close(); this.selected.set(null); window.setTimeout(() => this.trigger?.focus(), 0); }
  protected onCancel(event: Event): void { if (this.busy()) event.preventDefault(); else { this.selected.set(null); window.setTimeout(() => this.trigger?.focus(), 0); } }

  protected async confirmAction(): Promise<void> {
    const tenant = this.selected(); if (!tenant || this.busy()) return;
    const action = tenant.status === 'ACTIVE' ? 'deactivate' : 'reactivate'; this.busy.set(true); this.actionError.set('');
    try {
      const result = await this.access.request<Tenant>(`tenants/${tenant.id}/${action}`, { method: 'POST' });
      this.tenants.update(rows => rows.map(row => row.id === tenant.id ? result.data : row));
      this.announcement.set(`${tenant.name} sekarang ${result.data.status === 'ACTIVE' ? 'aktif' : 'nonaktif'}.`);
      this.dialog()?.nativeElement.close(); this.selected.set(null); await this.load(this.page());
    } catch (e) {
      if (e instanceof AccessFailure && e.status === 403) {
        await this.access.refresh().catch(() => undefined);
        if (!this.access.hasPermission('tenants.read')) { this.tenants.set([]); this.pagination.set(null); this.hasLoaded.set(false); this.dialog()?.nativeElement.close(); this.selected.set(null); await this.router.navigateByUrl('/denied'); }
        else this.actionError.set('Akses untuk tindakan ini ditolak. Status tenant belum diubah.');
      } else if (e instanceof AccessFailure && e.status === 404) {
        this.actionError.set('Tenant tidak ditemukan atau tidak lagi tersedia.'); await this.load(this.page());
      } else if (e instanceof AccessFailure && e.status === 401) { this.tenants.set([]); this.dialog()?.nativeElement.close(); this.selected.set(null); }
      else this.actionError.set('Perubahan status gagal. Coba lagi.');
    } finally { this.busy.set(false); }
  }

  private async refreshAfterDenial(): Promise<void> {
    this.tenants.set([]); this.pagination.set(null);
    try { await this.access.refresh(); if (!this.access.hasPermission('tenants.read')) await this.router.navigateByUrl('/denied'); else { this.error.set('Daftar tenant gagal dimuat'); this.errorDetail.set('Akses ditolak. Daftar tidak dimuat ulang secara otomatis.'); } }
    catch (e) { if (e instanceof AccessFailure && e.status === 403) await this.router.navigateByUrl('/denied'); else if (!this.access.token()) await this.router.navigateByUrl('/login'); else await this.router.navigateByUrl('/access-error'); }
  }
}
