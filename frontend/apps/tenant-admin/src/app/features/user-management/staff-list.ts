import { Component, DestroyRef, effect, ElementRef, inject, signal, untracked, viewChild } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AccessRequestFailure, TenantAdminAccess } from '../../core/tenant-admin-access';

interface StaffAccount { id: string; username: string; roleId: string; roleCode: string; status: 'ACTIVE' | 'INACTIVE' | 'ARCHIVED'; owner: boolean; }
interface Role { id: string; code: string; name: string; permissions: string[]; }
interface Credential { username: string; password: string; }

@Component({
  selector: 'app-staff-list',
  imports: [RouterLink],
  templateUrl: './staff-list.html',
  styleUrl: './staff-list.css',
})
export class StaffList {
  protected readonly location = window.location;
  protected readonly access = inject(TenantAdminAccess);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly accounts = signal<StaffAccount[]>([]);
  protected readonly roles = signal<Role[]>([]);
  private readonly roleOptions = signal<Role[]>([]);
  private readonly targetRole = signal<Role | null>(null);
  protected readonly optionsLoading = signal(false);
  protected readonly optionsFailed = signal(false);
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
  private readonly assignmentDialog = viewChild<ElementRef<HTMLDialogElement>>('assignmentDialog');
  private readonly credentialsDialog = viewChild<ElementRef<HTMLDialogElement>>('credentialsDialog');
  private readonly base = this.getBase();
  private dataLoaded = false;
  private actorChecked = false;

  constructor() {
    const notice: unknown = this.router.currentNavigation()?.extras.state?.['staffNotice'];
    if (typeof notice === 'string') this.notice.set(notice);
    effect(() => {
      const confirm = this.confirmAction(); const confirmDialog = this.confirmDialog()?.nativeElement;
      if (confirm && confirmDialog && !confirmDialog.open) confirmDialog.showModal();
      else if (!confirm && confirmDialog?.open) confirmDialog.close();
      const credential = this.credentials(); const credentialsDialog = this.credentialsDialog()?.nativeElement;
      if (credential && credentialsDialog && !credentialsDialog.open) credentialsDialog.showModal();
      else if (!credential && credentialsDialog?.open) credentialsDialog.close();
      const assignment = this.assignmentDialog()?.nativeElement;
      if (assignment && !assignment.open) assignment.showModal();
    });
    effect(() => {
      const state = this.access.permissionState();
      untracked(() => {
        if (state === 'ready') {
          if (!this.canReadUsers) {
            if (this.view().startsWith('staff') && this.view() !== 'staff-create') this.dataLoaded = false;
            this.accounts.set([]);
            this.account.set(null);
            this.actorOwner.set(false);
            this.actorChecked = false;
          }
          if (!this.canReadRoles) {
            if (this.view().startsWith('role') || this.view() === 'staff-create') this.dataLoaded = false;
            this.roles.set([]);
            this.role.set(null);
            this.roleOptions.set([]);
            this.targetRole.set(null);
            this.selectedPermissions.set([]);
            this.selectedPermissions.set([]);
          }
          void this.syncRoute();
        } else if (state === 'denied') {
          this.accounts.set([]);
          this.account.set(null);
          this.roles.set([]);
          this.role.set(null);
          this.roleOptions.set([]);
          this.credentials.set(null);
          this.confirmAction.set('');
          this.dataLoaded = false;
        }
      });
    });
    this.destroyRef.onDestroy(() => this.credentials.set(null));
  }
  protected cancelRoleAssignment(): void {
    if (this.saving()) return;
    this.assignmentDialog()?.nativeElement.close();
    this.view.set('staff-detail');
    this.error.set('');
  }
  protected cancelAccountAction(): void {
    if (this.actionBusy()) return;
    this.confirmDialog()?.nativeElement.close();
    this.confirmAction.set('');
  }

  protected get isOwner(): boolean { return this.actorOwner(); }
  protected get canReadUsers(): boolean { return this.access.hasPermission('users.read'); }
  protected get canAssignRole(): boolean { return this.access.hasPermission('users.role.assign'); }
  protected get canReadRoles(): boolean { return this.access.hasPermission('users.role.assign') || this.access.hasPermission('roles.create') || this.access.hasPermission('roles.permissions.update'); }
  protected get assignableRoles(): Role[] {
    const mine = new Set(this.access.permissionCodes());
    const target = this.view() === 'staff-role-edit' ? this.account() : null;
    return this.roleOptions().filter((candidate) =>
      candidate.id !== target?.roleId &&
      (this.isOwner || candidate.code !== 'TENANT_ADMIN') &&
      candidate.permissions.every((permission) => mine.has(permission)));
  }
  protected get canChangeRole(): boolean {
    const target = this.account();
    return this.canReadUsers && this.canAssignRole && !!target && !target.owner &&
      target.status !== 'ARCHIVED' && (target.roleCode !== 'TENANT_ADMIN' || this.isOwner);
  }
  protected get canSaveRoleAssignment(): boolean {
    const target = this.account();
    return this.canChangeRole && !!target && this.permissionsCoverRole(target.roleId) === true &&
      this.assignableRoles.some((role) => role.id === this.selectedRoleId());
  }
  protected get canManageAccountStatus(): boolean {
    return ['reset', 'deactivate', 'activate', 'archive'].some((action) => this.canAct(action));
  }
  protected get canStartRoleChange(): boolean {
    const target = this.account();
    return this.canChangeRole && !!target && this.permissionsCoverRole(target.roleId) !== false;
  }
  protected get listQuery(): { page: number } | undefined {
    return this.page() > 0 ? { page: this.page() + 1 } : undefined;
  }
  protected get routeBase(): string { return this.base; }
  protected get storeAdminUrl(): string { return this.base.replace(/\/tim-akses$/, ''); }
  protected inputValue(event: Event): string { return (event.target as HTMLInputElement).value; }

  private async syncRoute(): Promise<void> {
    const [, section, item, editor] = this.route.snapshot.url.map(({ path }) => path);
    const id = this.route.snapshot.paramMap.get('id') ?? '';
    const requestedPage = Number(this.route.snapshot.queryParamMap.get('page') ?? 1);
    const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 && requestedPage <= 2147483647 ? requestedPage - 1 : 0;
    const view = section === 'role'
      ? (item === 'tambah' ? 'role-create' : editor === 'izin' ? 'role-permissions' : id ? 'role-detail' : 'roles')
      : (item === 'tambah' ? 'staff-create' : id ? 'staff-detail' : 'staff');
    if (!this.dataLoaded || this.page() !== page || this.id() !== id) {
      this.dataLoaded = false;
      this.page.set(page);
      this.id.set(id);
      this.view.set(view);
    }
    if (this.canReadUsers && !this.actorChecked && view.startsWith('staff')) void this.loadActor();
    if (view === 'staff' && this.canReadUsers && !this.dataLoaded) await this.loadAccounts(page);
    if (view === 'roles' && this.canReadRoles && !this.dataLoaded) await this.loadRoles(page);
    if (view === 'staff-detail' && this.canReadUsers && !this.dataLoaded) await this.loadAccount(id);
    if (view === 'staff-create' && this.canCreateStaff && !this.dataLoaded) await this.loadAllRoles();
    if ((view === 'role-detail' || view === 'role-permissions') && this.canReadRoles && !this.dataLoaded) await this.loadRole(id);
  }

  protected get canCreateStaff(): boolean { return this.access.hasPermission('users.create') && this.canAssignRole; }
  protected get canCreateRole(): boolean { return this.access.hasPermission('roles.create'); }
  protected get canEditPermissions(): boolean { return this.access.hasPermission('roles.permissions.update'); }
  protected get canEditCurrentRole(): boolean { const current = this.role(); const mine = new Set(this.access.permissionCodes()); return !!current && this.canEditPermissions && current.code !== 'TENANT_ADMIN' && current.permissions.every((permission) => mine.has(permission)); }

  protected loadAccounts(page = this.page()): Promise<void> {
    return this.loadList<StaffAccount>('users', this.accounts.set, page, 'Daftar akun gagal dimuat.');
  }

  protected loadRoles(page = this.page()): Promise<void> {
    return this.loadList<Role>('roles', this.roles.set, page, 'Daftar role gagal dimuat.');
  }

  private async loadList<T>(resource: 'users' | 'roles', setItems: (items: T[]) => void, page: number, fallback: string): Promise<void> {
    if (this.loading()) return;
    this.dataLoaded = true;
    this.loading.set(true);
    this.error.set('');
    try {
      const fetchPage = (index: number) => this.access.request<T[]>(`tenant/${resource}?page=${index}&size=20`);
      let result = await fetchPage(page);
      const lastPage = Math.max(0, (result.meta?.totalPages ?? 1) - 1);
      if (page > lastPage) {
        page = lastPage;
        result = await fetchPage(page);
      }
      if (this.destroyRef.destroyed || (resource === 'users' ? !this.canReadUsers : !this.canReadRoles)) {
        this.dataLoaded = false;
        return;
      }
      setItems(result.data);
      this.page.set(page);
      this.total.set(result.meta?.totalElements ?? result.data.length);
      this.totalPages.set(result.meta?.totalPages ?? 1);
      if ((Number(this.route.snapshot.queryParamMap.get('page')) || 1) !== page + 1) {
        await this.router.navigate([], { relativeTo: this.route, queryParams: this.listQuery, replaceUrl: true });
      }
    } catch (error) {
      setItems([]);
      await this.handleError(error, fallback);
    } finally {
      this.loading.set(false);
    }
  }

  protected goToPage(page: number): void {
    if (this.loading()) return;
    void this.router.navigate([], { relativeTo: this.route, queryParams: page ? { page: page + 1 } : undefined });
  }

  protected async loadAllRoles(): Promise<void> {
    if (!this.canAssignRole || this.optionsLoading()) return;
    this.dataLoaded = true;
    this.optionsLoading.set(true);
    this.optionsFailed.set(false);
    this.roleOptions.set([]);
    try {
      const collected: Role[] = [];
      let page = 0;
      let pages = 1;
      do {
        const result = await this.access.request<Role[]>(`tenant/roles?page=${page}&size=100`);
        collected.push(...result.data);
        pages = result.meta?.totalPages ?? 1;
        page++;
      } while (page < pages && !this.destroyRef.destroyed && this.canAssignRole);
      if (!this.destroyRef.destroyed && this.canAssignRole && page >= pages) this.roleOptions.set(collected);
      else this.dataLoaded = false;
    } catch (error) {
      this.optionsFailed.set(true);
      await this.handleError(error, 'Daftar role gagal dimuat.');
    } finally {
      this.optionsLoading.set(false);
    }
  }

  protected retryRead(): void {
    this.error.set('');
    this.dataLoaded = false;
    void this.syncRoute();
  }

  protected openRoleAssignment(): void {
    if (!this.canStartRoleChange) return;
    this.selectedRoleId.set('');
    this.phone.set('');
    this.error.set('');
    this.view.set('staff-role-edit');
    void this.loadAllRoles();
  }

  private permissionsCoverRole(id: string): boolean | undefined {
    const role = this.roleOptions().find((option) => option.id === id) ?? this.targetRole();
    if (role?.id !== id) return undefined;
    const permissions = this.access.permissionCodes();
    return role.permissions.every((code) => permissions.includes(code));
  }

  private async loadAccount(id: string): Promise<void> {
    this.dataLoaded = true;
    this.loading.set(true);
    this.targetRole.set(null);
    try {
      const result = await this.access.request<StaffAccount>(`tenant/users/${encodeURIComponent(id)}`);
      if (!this.canReadUsers || this.id() !== id) return;
      this.account.set(result.data);
      if (this.canReadRoles) {
        try {
          const role = await this.access.request<Role>(`tenant/roles/${result.data.roleId}`);
          if (this.canReadRoles && this.id() === id) this.targetRole.set(role.data);
        } catch { /* Reading the account does not require reading its role. */ }
      }
    } catch (error) {
      this.account.set(null);
      await this.handleError(error, 'Detail akun gagal dimuat.', 'Akun tidak ditemukan.');
    } finally {
      this.loading.set(false);
    }
  }

  private async loadActor(): Promise<void> {
    const subject = this.access.sessionSubject;
    if (!subject || this.actorChecked || !this.canReadUsers) return;
    this.actorChecked = true;
    try {
      const result = await this.access.request<StaffAccount>(`tenant/users/${encodeURIComponent(subject)}`);
      if (this.access.sessionSubject === subject && this.canReadUsers) this.actorOwner.set(result.data.owner);
    } catch {
      this.actorOwner.set(false);
      this.actorChecked = false;
    }
  }

  private async loadRole(id: string): Promise<void> {
    this.dataLoaded = true;
    this.loading.set(true);
    try {
      const result = await this.access.request<Role>(`tenant/roles/${encodeURIComponent(id)}`);
      if (!this.canReadRoles || this.id() !== id) return;
      this.role.set(result.data);
      this.selectedPermissions.set(result.data.permissions);
    } catch (error) {
      this.role.set(null);
      await this.handleError(error, 'Detail role gagal dimuat.', 'Role tidak ditemukan.');
    } finally {
      this.loading.set(false);
    }
  }

  protected async createStaff(event: Event): Promise<void> {
    event.preventDefault();
    if (!this.canCreateStaff || this.saving() || this.optionsLoading()) return;
    this.error.set('');
    const selected = this.assignableRoles.find((candidate) => candidate.id === this.selectedRoleId());
    if (!this.username().trim() || !selected) { this.error.set('Isi username dan pilih role.'); return; }
    if (selected.code === 'TENANT_ADMIN' && !this.phone().trim()) { this.error.set('Nomor HP wajib untuk Admin Tenant.'); return; }
    this.saving.set(true);
    try {
      const result = await this.access.request<{ account: StaffAccount; temporaryPassword: string }>('tenant/users', {
        method: 'POST',
        body: { username: this.username().trim(), roleId: selected.id, ...(selected.code === 'TENANT_ADMIN' ? { phoneNumber: this.phone().trim() } : {}) },
      });
      if (this.destroyRef.destroyed || this.access.permissionState() === 'denied') return;
      this.createdAccountId.set(result.data.account.id);
      this.credentials.set({ username: result.data.account.username, password: result.data.temporaryPassword });
      this.passwordVisible.set(false);
      this.username.set('');
      this.phone.set('');
      this.selectedRoleId.set('');
    } catch (error) {
      await this.handleRoleSelectionError(error, 'Akun tidak dapat dibuat. Periksa isian lalu coba lagi.');
    }
    finally { this.saving.set(false); }
  }
  protected async saveRole(): Promise<void> {
    if (!this.canCreateRole || this.saving()) return;
    this.error.set(''); if (!this.roleName().trim() || !this.roleCode().trim()) { this.error.set('Isi nama dan kode role.'); return; }
    this.saving.set(true);
    try {
      const result = await this.access.request<Role>('tenant/roles', { method: 'POST', body: { name: this.roleName().trim(), code: this.roleCode().trim() } });
      await this.router.navigate([`${this.base}/role/${result.data.id}`], { queryParams: this.listQuery, state: { staffNotice: 'Role berhasil dibuat.' } });
    }
    catch (error) { await this.handleMutationError(error, 'Role tidak dapat dibuat. Periksa nama dan kode.'); }
    finally { this.saving.set(false); }
  }
  protected async savePermissions(): Promise<void> {
    const role = this.role();
    if (!role || !this.canEditCurrentRole || this.saving() || !this.permissionsChanged()) return;
    this.saving.set(true); this.error.set('');
    try {
      await this.access.request<Role>(`tenant/roles/${role.id}/permissions`, { method: 'PUT', body: { permissions: this.selectedPermissions() } });
      await this.router.navigate([`${this.base}/role/${role.id}`], { queryParams: this.listQuery, state: { staffNotice: 'Izin role diperbarui.' } });
    }
    catch (error) {
      await this.handleMutationError(error, 'Izin role tidak dapat diperbarui.');
      if (this.canReadRoles && this.shouldReloadTarget(error)) await this.loadRole(role.id);
    }
    finally { this.saving.set(false); }
  }
  protected async assignRole(): Promise<void> {
    const target = this.account();
    const role = this.assignableRoles.find((candidate) => candidate.id === this.selectedRoleId());
    if (!target || !role || !this.canSaveRoleAssignment || this.saving() || this.optionsLoading()) return;
    if (role.code === 'TENANT_ADMIN' && !this.phone().trim()) { this.error.set('Nomor HP wajib untuk Admin Tenant.'); return; }
    this.saving.set(true); this.error.set('');
    try {
      const result = await this.access.request<StaffAccount>(`tenant/users/${target.id}/role`, {
        method: 'PUT',
        body: { roleId: role.id, ...(role.code === 'TENANT_ADMIN' ? { phoneNumber: this.phone().trim() } : {}) },
      });
      this.account.set(result.data);
      this.targetRole.set(role);
      this.view.set('staff-detail');
      this.notice.set('Role diperbarui.');
    } catch (error) {
      await this.handleRoleSelectionError(error, 'Role tidak dapat diperbarui.');
      if (this.canReadUsers && this.shouldReloadTarget(error)) {
        this.view.set('staff-detail');
        await this.loadAccount(target.id);
      }
    }
    finally { this.saving.set(false); }
  }
  protected async executeAction(): Promise<void> {
    const target = this.account(); const action = this.confirmAction();
    if (!target || !this.canAct(action) || this.actionBusy()) return;
    const spec: Record<string, { path: string; method: string }> = { reset: { path: `tenant/users/${target.id}/reset-password`, method: 'POST' }, deactivate: { path: `tenant/users/${target.id}/deactivate`, method: 'POST' }, activate: { path: `tenant/users/${target.id}/activate`, method: 'POST' }, archive: { path: `tenant/users/${target.id}`, method: 'DELETE' } };
    this.actionBusy.set(true); this.error.set('');
    try {
      const result = await this.access.request<StaffAccount | { temporaryPassword: string }>(spec[action].path, { method: spec[action].method });
      if (this.destroyRef.destroyed || this.access.permissionState() === 'denied') return;
      this.confirmDialog()?.nativeElement.close();
      this.confirmAction.set('');
      if (action === 'reset') { this.credentials.set({ username: target.username, password: (result.data as { temporaryPassword: string }).temporaryPassword }); this.passwordVisible.set(false); }
      else if (action === 'archive') {
        await this.router.navigate([`${this.base}/staf`], { queryParams: this.listQuery, state: { staffNotice: 'Akun diarsipkan.' } });
      } else {
        this.account.set(result.data as StaffAccount);
        this.notice.set(action === 'activate' ? 'Akun diaktifkan kembali.' : 'Akun dinonaktifkan.');
      }
    } catch (error) {
      this.confirmAction.set('');
      await this.handleMutationError(error, 'Tindakan gagal. Muat ulang detail untuk memeriksa status sebelum mencoba lagi.');
      if (this.canReadUsers && this.shouldReloadTarget(error)) await this.loadAccount(target.id);
    }
    finally { this.actionBusy.set(false); }
  }
  protected protectedLabel(account: StaffAccount): string { return account.owner ? 'Pemilik Tenant' : account.roleCode === 'TENANT_ADMIN' ? 'Admin Tenant' : '—'; }
  protected statusLabel(status: StaffAccount['status']): string { return status === 'ACTIVE' ? 'Aktif' : status === 'INACTIVE' ? 'Nonaktif' : 'Diarsipkan'; }
  protected roleLabel(code: string): string { return code === 'TENANT_ADMIN' ? 'Admin Tenant' : code; }
  protected roleCodeFor(id: string): string | undefined { return this.assignableRoles.find((item) => item.id === id)?.code; }
  protected permissionGroups(codes: string[] = this.access.permissionCodes()): { name: string; codes: string[] }[] {
    const groups = new Map<string, string[]>();
    for (const code of codes) { const prefix = code.split('.')[0]; const name = ({ catalog: 'Katalog', inventory: 'Inventaris', users: 'Akun', roles: 'Role', store_settings: 'Pengaturan Toko' } as Record<string, string>)[prefix] ?? prefix; groups.set(name, [...(groups.get(name) ?? []), code]); }
    return [...groups].map(([name, codes]) => ({ name, codes }));
  }
  protected canAct(action: string): boolean {
    const target = this.account();
    if (!this.canReadUsers || !target || target.owner || target.roleCode === 'TENANT_ADMIN' || target.status === 'ARCHIVED') return false;
    switch (action) {
      case 'reset': return this.access.hasPermission('users.password.reset') && this.permissionsCoverRole(target.roleId) !== false;
      case 'deactivate': return this.access.hasPermission('users.deactivate') && target.status === 'ACTIVE';
      case 'activate': return this.access.hasPermission('users.activate') && target.status === 'INACTIVE';
      case 'archive': return this.access.hasPermission('users.archive');
      default: return false;
    }
  }
  protected addedPermissions(): string[] { return this.selectedPermissions().filter((code) => !this.role()?.permissions.includes(code)); }
  protected removedPermissions(): string[] { return (this.role()?.permissions ?? []).filter((code) => !this.selectedPermissions().includes(code)); }
  protected permissionsChanged(): boolean { return !!(this.addedPermissions().length || this.removedPermissions().length); }
  protected togglePermission(code: string, checked: boolean): void { const current = new Set(this.selectedPermissions()); if (checked) current.add(code); else current.delete(code); this.selectedPermissions.set([...current]); }
  protected async copyPassword(): Promise<void> { const value = this.credentials()?.password; if (!value) return; try { await navigator.clipboard.writeText(value); this.notice.set('Password sementara disalin.'); } catch { this.notice.set('Penyalinan gagal. Pilih dan salin password sebelum menutup dialog.'); } }
  protected closeCredentials(): void {
    const id = this.createdAccountId();
    this.credentialsDialog()?.nativeElement.close();
    this.credentials.set(null);
    this.createdAccountId.set('');
    this.passwordVisible.set(false);
    if (id) void this.router.navigate([`${this.base}/staf${this.canReadUsers ? `/${id}` : ''}`], { queryParams: this.listQuery });
  }
  private async handleRoleSelectionError(error: unknown, fallback: string): Promise<void> {
    if (error instanceof AccessRequestFailure && error.status === 404 && this.canAssignRole) {
      this.selectedRoleId.set('');
      await this.loadAllRoles();
      if (!this.optionsFailed()) this.error.set('Pilihan role sudah tidak tersedia. Pilih kembali role.');
      return;
    }
    await this.handleMutationError(error, fallback);
  }
  private shouldReloadTarget(error: unknown): boolean {
    return error instanceof AccessRequestFailure && (error.status === 403 || error.status === 409) ||
      error instanceof Error && error.message === 'NETWORK';
  }
  private async handleMutationError(error: unknown, fallback: string): Promise<void> {
    if (error instanceof Error && (error.message === 'NETWORK' || error instanceof AccessRequestFailure && error.status >= 500)) {
      this.error.set('Hasil tindakan belum dapat dikonfirmasi. Periksa daftar atau detail sebelum mencoba lagi.');
      return;
    }
    if (error instanceof AccessRequestFailure && error.code === 'DATA_CONFLICT') {
      this.error.set('Username atau kode role mungkin sudah digunakan. Periksa isian sebelum mencoba lagi.');
      return;
    }
    if (error instanceof AccessRequestFailure && error.code === 'RESERVED_ROLE') {
      this.error.set('Gunakan kode lain. TENANT_ADMIN dicadangkan untuk role bawaan.');
      return;
    }
    await this.handleError(error, fallback);
  }
  private async handleError(error: unknown, fallback: string, missing = 'Data tidak ditemukan di toko ini.'): Promise<void> {
    if (error instanceof AccessRequestFailure && error.status === 401) { this.error.set('Sesi berakhir. Masuk kembali untuk melanjutkan.'); return; }
    if (error instanceof AccessRequestFailure && error.status === 403) { this.error.set('Anda tidak memiliki izin untuk tindakan ini.'); try { await this.access.refresh(); } catch { /* access state handles denial */ } return; }
    if (error instanceof AccessRequestFailure && error.status === 404) { this.error.set(missing); return; }
    this.error.set(fallback);
  }
  private getBase(): string { const parts = location.pathname.split('/').filter(Boolean); return `/${parts[0] === 'admin' ? '' : `${parts[0]}/`}admin/tim-akses`.replace('//', '/'); }
}
