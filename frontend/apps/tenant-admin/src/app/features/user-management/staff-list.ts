import { Component, effect, ElementRef, inject, signal, viewChild } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import { AccessRequestFailure, TenantAdminAccess } from '../../core/tenant-admin-access';

interface StaffAccount { id: string; username: string; roleId: string; roleCode: string; status: 'ACTIVE' | 'INACTIVE' | 'ARCHIVED'; owner: boolean; }
interface Role { id: string; code: string; name: string; permissions: string[]; }
interface Credential { username: string; password: string; }

@Component({
  selector: 'app-staff-list',
  templateUrl: './staff-list.html',
  styleUrl: './staff-list.css',
})
export class StaffList {
  protected readonly location = window.location;
  protected readonly access = inject(TenantAdminAccess);
  private readonly router = inject(Router);
  protected readonly accounts = signal<StaffAccount[]>([]);
  protected readonly roles = signal<Role[]>([]);
  protected readonly account = signal<StaffAccount | null>(null);
  protected readonly role = signal<Role | null>(null);
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly error = signal('');
  protected readonly notice = signal('');
  protected readonly page = signal(0);
  protected readonly total = signal(0);
  protected readonly totalPages = signal(0);
  protected readonly view = signal('staff');
  protected readonly id = signal('');
  protected readonly username = signal('');
  protected readonly phone = signal('');
  protected readonly selectedRoleId = signal('');
  protected readonly roleName = signal('');
  protected readonly roleCode = signal('');
  protected readonly selectedPermissions = signal<string[]>([]);
  protected readonly credentials = signal<Credential | null>(null);
  protected readonly createdAccountId = signal('');
  protected readonly passwordVisible = signal(false);
  protected readonly confirmAction = signal('');
  protected readonly actionBusy = signal(false);
  protected readonly actorOwner = signal(false);
  private readonly confirmDialog = viewChild<ElementRef<HTMLDialogElement>>('confirmDialog');
  private readonly credentialsDialog = viewChild<ElementRef<HTMLDialogElement>>('credentialsDialog');
  private readonly base = this.getBase();
  private hasLoaded = false;
  private rolesComplete = false;
  private actorChecked = false;

  constructor() {
    effect(() => {
      const confirm = this.confirmAction(); const confirmDialog = this.confirmDialog()?.nativeElement;
      if (confirm && confirmDialog && !confirmDialog.open) confirmDialog.showModal();
      else if (!confirm && confirmDialog?.open) confirmDialog.close();
      const credential = this.credentials(); const credentialsDialog = this.credentialsDialog()?.nativeElement;
      if (credential && credentialsDialog && !credentialsDialog.open) credentialsDialog.showModal();
      else if (!credential && credentialsDialog?.open) credentialsDialog.close();
    });
    effect(() => {
      const state = this.access.permissionState();
      if (state === 'ready') { if (this.canReadUsers && !this.actorChecked) void this.loadActor(); void this.syncRoute(); }
      else if (state === 'denied') { this.accounts.set([]); this.account.set(null); this.roles.set([]); this.role.set(null); this.hasLoaded = false; }
    });
    this.router.events.pipe(filter((event) => event instanceof NavigationEnd)).subscribe(() => void this.syncRoute());
  }

  protected get isOwner(): boolean { return this.actorOwner(); }
  protected get isProtected(): boolean { const target = this.account(); return !!target && (target.owner || target.roleCode === 'TENANT_ADMIN'); }
  protected get canReadUsers(): boolean { return this.access.hasPermission('users.read'); }
  protected get canAssignRole(): boolean { return this.access.hasPermission('users.role.assign'); }
  protected get canReadRoles(): boolean { return this.access.hasPermission('users.role.assign') || this.access.hasPermission('roles.create') || this.access.hasPermission('roles.permissions.update'); }
  protected get assignableRoles(): Role[] {
    const mine = new Set(this.access.permissionCodes());
    return this.roles().filter((candidate) => (this.isOwner || candidate.code !== 'TENANT_ADMIN') && candidate.permissions.every((permission) => mine.has(permission)));
  }
  protected get routeBase(): string { return this.base; }
  protected get storeAdminUrl(): string { return this.base.replace(/\/tim-akses$/, ''); }
  protected inputValue(event: Event): string { return (event.target as HTMLInputElement).value; }

  private async syncRoute(): Promise<void> {
    if (this.access.permissionState() !== 'ready') return;
    const parts = this.router.url.split('?')[0].split('/').filter(Boolean);
    const previous = this.view();
    const staffIndex = parts.lastIndexOf('staf');
    const roleIndex = parts.lastIndexOf('role');
    if (staffIndex >= 0) {
      const tail = parts.slice(staffIndex + 1);
      this.id.set(tail.find((part) => part !== 'tambah' && part !== 'izin') ?? '');
      this.view.set(tail[0] === 'tambah' ? 'staff-create' : tail.includes('izin') ? 'role-permissions' : this.id() ? 'staff-detail' : 'staff');
      if (previous !== this.view()) this.hasLoaded = false;
      if (this.canReadUsers && !this.hasLoaded) await this.loadAccounts(0);
      if (this.id() && this.canReadUsers && this.account()?.id !== this.id()) await this.loadAccount(this.id());
      if (this.view() === 'staff-create' && this.canCreateStaff) await this.loadAllRoles();
      return;
    }
    if (roleIndex >= 0) {
      const tail = parts.slice(roleIndex + 1);
      this.id.set(tail.find((part) => part !== 'tambah' && part !== 'izin') ?? '');
      this.view.set(tail[0] === 'tambah' ? 'role-create' : tail.includes('izin') ? 'role-permissions' : this.id() ? 'role-detail' : 'roles');
      if (previous !== this.view()) this.hasLoaded = false;
      if (this.canReadRoles && !this.hasLoaded) await this.loadRoles(0);
      if (this.id() && this.canReadRoles && this.role()?.id !== this.id()) await this.loadRole(this.id());
      return;
    }
    this.view.set('staff');
  }

  protected get canCreateStaff(): boolean { return this.access.hasPermission('users.create') && this.canAssignRole; }
  protected get canCreateRole(): boolean { return this.access.hasPermission('roles.create'); }
  protected get canEditPermissions(): boolean { return this.access.hasPermission('roles.permissions.update'); }
  protected get canEditCurrentRole(): boolean { const current = this.role(); const mine = new Set(this.access.permissionCodes()); return !!current && this.canEditPermissions && current.code !== 'TENANT_ADMIN' && current.permissions.every((permission) => mine.has(permission)); }
  protected async loadAccounts(page = this.page()): Promise<void> {
    if (!this.canReadUsers || this.loading()) return;
    this.loading.set(true); this.error.set(''); this.notice.set(''); this.accounts.set([]); this.hasLoaded = false;
    try {
      const result = await this.access.request<StaffAccount[]>(`tenant/users?page=${page}&size=20`);
      if (!this.canReadUsers) return;
      this.accounts.set(result.data); this.page.set(page); this.total.set(result.meta?.totalElements ?? result.data.length); this.totalPages.set(result.meta?.totalPages ?? 1); this.hasLoaded = true;
    } catch (error) { await this.handleError(error, 'Daftar akun gagal dimuat.'); }
    finally { this.loading.set(false); }
  }
  protected async loadRoles(page = 0): Promise<void> {
    if (!this.canReadRoles || this.loading()) return;
    this.loading.set(true); this.error.set(''); this.roles.set([]); this.hasLoaded = false;
    try { const result = await this.access.request<Role[]>(`tenant/roles?page=${page}&size=20`); this.roles.set(result.data); this.rolesComplete = false; this.page.set(page); this.total.set(result.meta?.totalElements ?? result.data.length); this.totalPages.set(result.meta?.totalPages ?? 1); this.hasLoaded = true; }
    catch (error) { await this.handleError(error, 'Daftar role gagal dimuat.'); }
    finally { this.loading.set(false); }
  }
  private async loadAllRoles(): Promise<void> {
    if (this.rolesComplete || !this.canAssignRole) return;
    this.loading.set(true); this.error.set('');
    try {
      const collected: Role[] = []; let page = 0; let pages = 1;
      do { const result = await this.access.request<Role[]>(`tenant/roles?page=${page}&size=100`); collected.push(...result.data); pages = result.meta?.totalPages ?? 1; page += 1; } while (page < pages);
      this.roles.set(collected); this.rolesComplete = true;
    }
    catch (error) { await this.handleError(error, 'Daftar role gagal dimuat.'); }
    finally { this.loading.set(false); }
  }
  private async loadAccount(id: string): Promise<void> {
    try { const result = await this.access.request<StaffAccount>(`tenant/users/${encodeURIComponent(id)}`); this.account.set(result.data); }
    catch (error) { this.account.set(null); await this.handleError(error, 'Akun tidak ditemukan.'); }
  }
  private async loadActor(): Promise<void> {
    const subject = this.access.sessionSubject; if (!subject || this.actorChecked || !this.canReadUsers) return;
    this.actorChecked = true;
    try { const result = await this.access.request<StaffAccount>(`tenant/users/${encodeURIComponent(subject)}`); this.actorOwner.set(result.data.owner); }
    catch { this.actorOwner.set(false); }
  }
  private async loadRole(id: string): Promise<void> {
    try { const result = await this.access.request<Role>(`tenant/roles/${encodeURIComponent(id)}`); this.role.set(result.data); this.selectedPermissions.set(result.data.permissions ?? []); }
    catch (error) { this.role.set(null); await this.handleError(error, 'Role tidak ditemukan.'); }
  }
  protected async createStaff(event: Event): Promise<void> {
    event.preventDefault(); this.error.set('');
    const selected = this.roles().find((candidate) => candidate.id === this.selectedRoleId());
    if (!this.username().trim() || !selected) { this.error.set('Isi username dan pilih role.'); return; }
    if (selected.code === 'TENANT_ADMIN' && !this.phone().trim()) { this.error.set('Nomor HP wajib untuk Admin Tenant.'); return; }
    this.saving.set(true);
    try { const result = await this.access.request<{ account: StaffAccount; temporaryPassword: string }>('tenant/users', { method: 'POST', body: { username: this.username().trim(), roleId: selected.id, ...(selected.code === 'TENANT_ADMIN' ? { phoneNumber: this.phone().trim() } : {}) } });
      this.createdAccountId.set(result.data.account.id); this.credentials.set({ username: result.data.account.username, password: result.data.temporaryPassword }); this.passwordVisible.set(false); this.username.set(''); this.phone.set(''); this.selectedRoleId.set('');
    } catch (error) { await this.handleError(error, 'Akun tidak dapat dibuat. Periksa isian lalu coba lagi.'); }
    finally { this.saving.set(false); }
  }
  protected async saveRole(): Promise<void> {
    this.error.set(''); if (!this.roleName().trim() || !this.roleCode().trim()) { this.error.set('Isi nama dan kode role.'); return; }
    this.saving.set(true);
    try { const result = await this.access.request<Role>('tenant/roles', { method: 'POST', body: { name: this.roleName().trim(), code: this.roleCode().trim() } }); this.role.set(result.data); this.roles.set([...this.roles(), result.data]); this.notice.set('Role berhasil dibuat.'); await this.router.navigateByUrl(`${this.base}/role/${result.data.id}`); }
    catch (error) { await this.handleError(error, 'Role tidak dapat dibuat. Periksa nama dan kode.'); }
    finally { this.saving.set(false); }
  }
  protected async savePermissions(): Promise<void> {
    const role = this.role(); if (!role || !this.canEditPermissions || role.code === 'TENANT_ADMIN') return;
    this.saving.set(true); this.error.set('');
    try { const result = await this.access.request<Role>(`tenant/roles/${role.id}/permissions`, { method: 'PUT', body: { permissions: this.selectedPermissions() } }); this.role.set(result.data); this.selectedPermissions.set(result.data.permissions); this.notice.set('Izin role diperbarui.'); await this.router.navigateByUrl(`${this.base}/role/${role.id}`); }
    catch (error) { await this.handleError(error, 'Izin role tidak dapat diperbarui.'); }
    finally { this.saving.set(false); }
  }
  protected async assignRole(): Promise<void> {
    const target = this.account(); const role = this.roles().find((candidate) => candidate.id === this.selectedRoleId());
    if (!target || !role || !this.canAssignRole) return;
    if (role.code === 'TENANT_ADMIN' && !this.phone().trim()) { this.error.set('Nomor HP wajib untuk Admin Tenant.'); return; }
    this.saving.set(true); this.error.set('');
    try { const result = await this.access.request<StaffAccount>(`tenant/users/${target.id}/role`, { method: 'PUT', body: { roleId: role.id, ...(role.code === 'TENANT_ADMIN' ? { phoneNumber: this.phone().trim() } : {}) } }); this.account.set(result.data); this.notice.set('Role diperbarui.'); this.confirmAction.set(''); await this.loadAccounts(this.page()); }
    catch (error) { await this.handleError(error, 'Role tidak dapat diperbarui.'); }
    finally { this.saving.set(false); }
  }
  protected async executeAction(): Promise<void> {
    const target = this.account(); const action = this.confirmAction(); if (!target || !action) return;
    const spec: Record<string, { path: string; method: string }> = { reset: { path: `tenant/users/${target.id}/reset-password`, method: 'POST' }, deactivate: { path: `tenant/users/${target.id}/deactivate`, method: 'POST' }, activate: { path: `tenant/users/${target.id}/activate`, method: 'POST' }, archive: { path: `tenant/users/${target.id}`, method: 'DELETE' } };
    this.actionBusy.set(true); this.error.set('');
    try {
      const result = await this.access.request<StaffAccount | { temporaryPassword: string }>(spec[action].path, { method: spec[action].method });
      this.confirmAction.set('');
      if (action === 'reset') { this.credentials.set({ username: target.username, password: (result.data as { temporaryPassword: string }).temporaryPassword }); this.passwordVisible.set(false); }
      else if (action === 'archive') { this.account.set(null); await this.router.navigateByUrl(`${this.base}/staf`); this.notice.set('Akun diarsipkan.'); await this.loadAccounts(this.page()); }
      else { this.account.set(result.data as StaffAccount); this.notice.set(action === 'activate' ? 'Akun diaktifkan kembali.' : 'Akun dinonaktifkan.'); await this.loadAccounts(this.page()); }
    } catch (error) { await this.handleError(error, 'Tindakan gagal. Muat ulang detail untuk memeriksa status sebelum mencoba lagi.'); }
    finally { this.actionBusy.set(false); }
  }
  protected protectedLabel(account: StaffAccount): string { return account.owner ? 'Pemilik Tenant' : account.roleCode === 'TENANT_ADMIN' ? 'Admin Tenant' : '—'; }
  protected statusLabel(status: StaffAccount['status']): string { return status === 'ACTIVE' ? 'Aktif' : status === 'INACTIVE' ? 'Nonaktif' : 'Diarsipkan'; }
  protected roleLabel(code: string): string { return code === 'TENANT_ADMIN' ? 'Admin Tenant' : code; }
  protected roleCodeFor(id: string): string | undefined { return this.roles().find((item) => item.id === id)?.code; }
  protected permissionGroups(): { name: string; codes: string[] }[] {
    const groups = new Map<string, string[]>();
    for (const code of this.access.permissionCodes()) { const prefix = code.split('.')[0]; const name = ({ catalog: 'Katalog', inventory: 'Inventaris', users: 'Akun', roles: 'Role', store_settings: 'Pengaturan Toko' } as Record<string, string>)[prefix] ?? prefix; groups.set(name, [...(groups.get(name) ?? []), code]); }
    return [...groups].map(([name, codes]) => ({ name, codes }));
  }
  protected canAct(action: string): boolean { const target = this.account(); if (!target || target.owner || target.roleCode === 'TENANT_ADMIN' || target.status === 'ARCHIVED') return false; return action === 'reset' ? this.access.hasPermission('users.password.reset') : action === 'deactivate' ? this.access.hasPermission('users.deactivate') && target.status === 'ACTIVE' : action === 'activate' ? this.access.hasPermission('users.activate') && target.status === 'INACTIVE' : action === 'archive' && this.access.hasPermission('users.archive'); }
  protected togglePermission(code: string, checked: boolean): void { const current = new Set(this.selectedPermissions()); if (checked) current.add(code); else current.delete(code); this.selectedPermissions.set([...current]); }
  protected async copyPassword(): Promise<void> { const value = this.credentials()?.password; if (!value) return; try { await navigator.clipboard.writeText(value); this.notice.set('Password sementara disalin.'); } catch { this.notice.set('Penyalinan gagal. Pilih dan salin password sebelum menutup dialog.'); } }
  protected closeCredentials(): void { const id = this.createdAccountId(); this.credentials.set(null); this.createdAccountId.set(''); this.passwordVisible.set(false); if (id && this.canReadUsers) void this.router.navigateByUrl(`${this.base}/staf/${id}`); }
  protected async handleError(error: unknown, fallback: string): Promise<void> {
    if (error instanceof AccessRequestFailure && error.status === 401) { this.error.set('Sesi berakhir. Masuk kembali untuk melanjutkan.'); return; }
    if (error instanceof AccessRequestFailure && error.status === 403) { this.error.set('Anda tidak memiliki izin untuk tindakan ini.'); try { await this.access.refresh(); } catch { /* access state handles denial */ } return; }
    if (error instanceof AccessRequestFailure && error.status === 404) { this.error.set('Data tidak ditemukan di toko ini.'); return; }
    this.error.set(fallback);
  }
  private getBase(): string { const parts = location.pathname.split('/').filter(Boolean); return `/${parts[0] === 'admin' ? '' : `${parts[0]}/`}admin/tim-akses`.replace('//', '/'); }
}
