import { Component, effect, inject, signal } from '@angular/core';
import { AccessRequestFailure, TenantAdminAccess } from '../../core/tenant-admin-access';

interface StaffAccount {
  id: string;
  username: string;
  roleCode: string;
  status: 'ACTIVE' | 'INACTIVE' | 'ARCHIVED';
  owner: boolean;
}

@Component({
  selector: 'app-staff-list',
  templateUrl: './staff-list.html',
  styleUrl: './staff-list.css',
})
export class StaffList {
  protected readonly access = inject(TenantAdminAccess);
  protected readonly accounts = signal<StaffAccount[]>([]);
  protected readonly loading = signal(false);
  protected readonly error = signal('');
  protected readonly page = signal(0);
  protected readonly total = signal(0);
  protected readonly totalPages = signal(0);
  private readonly hasLoaded = signal(false);

  constructor() {
    effect(() => {
      const state = this.access.permissionState();
      const canRead = this.access.hasPermission('users.read');
      if (state === 'ready' && canRead && !this.loading() && !this.hasLoaded()) {
        void this.loadPage(0);
      } else if (state === 'ready' && !canRead) {
        this.accounts.set([]);
        this.total.set(0);
        this.totalPages.set(0);
        this.page.set(0);
        this.hasLoaded.set(false);
      }
    });
  }

  protected async loadPage(page = this.page()): Promise<void> {
    if (!this.access.hasPermission('users.read') || this.loading()) return;
    this.page.set(page);
    this.loading.set(true);
    this.error.set('');
    this.accounts.set([]);
    this.hasLoaded.set(false);
    try {
      const query = new URLSearchParams({ page: String(page), size: '20' });
      const result = await this.access.request<StaffAccount[]>(`tenant/users?${query}`);
      if (!this.access.hasPermission('users.read')) return;
      this.accounts.set(result.data);
      this.total.set(result.meta?.totalElements ?? result.data.length);
      this.totalPages.set(result.meta?.totalPages ?? (result.data.length ? 1 : 0));
      this.hasLoaded.set(true);
    } catch (error) {
      if (error instanceof AccessRequestFailure && error.status === 403) {
        this.error.set('Akses daftar akun ditolak.');
        try { await this.access.refresh(); } catch { /* The denial state is handled by the access service. */ }
      } else if (error instanceof AccessRequestFailure && error.status === 401) {
        this.access.clearSession();
        this.error.set('Sesi berakhir. Muat ulang untuk masuk kembali.');
      } else {
        this.error.set('Daftar akun gagal dimuat.');
      }
      this.hasLoaded.set(true);
    } finally {
      this.loading.set(false);
    }
  }

  protected statusLabel(status: StaffAccount['status']): string {
    return status === 'ACTIVE' ? 'Aktif' : status === 'INACTIVE' ? 'Nonaktif' : 'Diarsipkan';
  }

  protected roleLabel(code: string): string {
    return code === 'TENANT_ADMIN' ? 'Admin Tenant' : code;
  }

  protected protectedLabel(account: StaffAccount): string {
    return account.owner ? 'Pemilik Tenant' : account.roleCode === 'TENANT_ADMIN' ? 'Admin Tenant' : '—';
  }
}
