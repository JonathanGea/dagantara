import { Component, ElementRef, inject, signal, viewChild } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AccessFailure, PlatformAdminAccess } from '../../core/platform-admin-access';
import { PlatformShell } from '../../layout/platform-shell';
import { Operator } from '../operators/operator-types';

interface Role { id: string; code: string; name: string; permissionCodes: string[]; }
interface Credentials { id: string; username: string; temporaryPassword: string; }

@Component({
  standalone: true,
  imports: [PlatformShell, RouterLink],
  template: `
    <pa-shell [username]="access.username()">
      <a class="detail-link" routerLink="/operators">← Kembali ke operator</a>
      <section class="page-heading"><div><p class="eyebrow">Platform / Operator</p><h1>Buat operator</h1><p class="description">Buat akun platform dengan satu role aktif. Operator baru wajib mengganti password sementara saat masuk.</p></div></section>
      <form class="card" (submit)="create($event)" novalidate>
        <div class="form-grid">
          <div class="field full"><label for="username">Username</label><input #usernameField id="username" name="username" autocomplete="off" maxlength="128" required [value]="username()" (input)="username.set(value($event)); formError.set('')" [attr.aria-invalid]="!!usernameError()" [attr.aria-describedby]="usernameError() ? 'username-error' : null"><p class="hint">Maksimum 128 karakter.</p>@if (usernameError()) { <p id="username-error" class="error" role="alert">{{ usernameError() }}</p> }</div>
          <div class="field full"><label for="role">Role aktif</label><select #roleField id="role" name="roleId" required [disabled]="rolesBusy() || !roles().length" [value]="roleId()" (change)="roleId.set(value($event)); formError.set('')"><option value="">{{ rolesBusy() ? 'Memuat role…' : rolesError() ? 'Role gagal dimuat' : roles().length ? 'Pilih satu role' : 'Tidak ada role yang dapat ditetapkan' }}</option>@for (role of roles(); track role.id) { <option [value]="role.id">{{ role.name }} ({{ role.code }})</option> }</select>@if (rolesError()) { <div class="error-panel" role="alert">{{ rolesError() }} <button type="button" class="secondary-button" (click)="loadRoles()">Coba lagi</button></div> } @else if (!rolesBusy() && !roles().length) { <p class="hint">Role hanya ditampilkan jika semua izinnya dapat didelegasikan oleh akun Anda.</p> }</div>
        </div>
        @if (formError()) { <p class="error-panel" role="alert">{{ formError() }}</p> }
        <div class="actions"><button class="primary-button" [disabled]="busy() || rolesBusy() || !roles().length">{{ busy() ? 'Membuat…' : 'Buat operator' }}</button><a class="secondary-button" routerLink="/operators">Batal</a></div>
      </form>
      <dialog #credentialDialog aria-labelledby="credential-title" (close)="clearCredential()"><h2 id="credential-title">Operator dibuat</h2>@if (credential(); as created) { <p>Akun <strong>{{ created.username }}</strong> siap masuk di Platform Admin. Password sementara hanya tampil pada layar ini.</p><div class="credential" [class.masked]="!showPassword()">{{ showPassword() ? created.temporaryPassword : '••••••••••••' }}</div><p class="hint">Sampaikan password ini secara aman. Saat login pertama, operator wajib menggantinya.</p><div class="actions"><button class="secondary-button" (click)="showPassword.update(v => !v)">{{ showPassword() ? 'Sembunyikan' : 'Tampilkan' }}</button><button class="secondary-button" (click)="copyPassword()">Salin</button><button class="primary-button" (click)="finish()">Selesai</button></div><p class="sr-only" role="status">{{ announcement() }}</p> }</dialog>
    </pa-shell>
  `,
  styleUrl: './account-pages.css',
})
export class OperatorCreatePage {
  protected readonly access = inject(PlatformAdminAccess);
  private readonly router = inject(Router);
  private readonly dialog = viewChild<ElementRef<HTMLDialogElement>>('credentialDialog');
  private readonly usernameInput = viewChild<ElementRef<HTMLInputElement>>('usernameField');
  private readonly roleInput = viewChild<ElementRef<HTMLSelectElement>>('roleField');
  protected readonly username = signal(''); protected readonly roleId = signal('');
  protected readonly roles = signal<Role[]>([]); protected readonly rolesBusy = signal(true); protected readonly rolesError = signal('');
  protected readonly busy = signal(false); protected readonly formError = signal(''); protected readonly usernameError = signal('');
  protected readonly credential = signal<Credentials | null>(null); protected readonly showPassword = signal(false); protected readonly announcement = signal('');
  protected readonly value = (event: Event) => (event.target as HTMLInputElement | HTMLSelectElement).value;
  private trigger: HTMLElement | null = null;
  private isInitial = false;

  constructor() { void this.loadRoles(); void this.loadActor(); }
  protected async loadRoles(): Promise<void> {
    this.rolesBusy.set(true); this.rolesError.set('');
    try {
      const result = await this.access.request<Role[]>('roles');
      this.roles.set((result.data ?? []).filter(role => role.permissionCodes.every(code => this.access.permissionCodes().includes(code)) && (role.code !== 'SUPERADMIN' || this.isInitial)));
    } catch (error) { if (error instanceof AccessFailure && error.status === 403) await this.denied('Akses daftar role ditolak.'); else this.rolesError.set('Role platform tidak dapat dimuat. Coba lagi.'); }
    finally { this.rolesBusy.set(false); }
  }
  private async loadActor(): Promise<void> {
    const sub = this.subject(); if (!sub || !this.access.hasPermission('users.read')) return;
    try { this.isInitial = (await this.access.request<Operator>(`users/${encodeURIComponent(sub)}`)).data.initialPlatformAdmin; }
    catch { this.isInitial = false; }
    if (!this.rolesBusy()) await this.loadRoles();
  }
  private subject(): string { try { const part = this.access.token().split('.')[1]; return part ? String(JSON.parse(atob(part.replace(/-/g, '+').replace(/_/g, '/'))).sub ?? '') : ''; } catch { return ''; } }
  protected async create(event: Event): Promise<void> {
    event.preventDefault(); this.formError.set(''); this.usernameError.set('');
    if (!this.username().trim()) { this.usernameError.set('Masukkan username.'); this.usernameInput()?.nativeElement.focus(); return; }
    if (!this.roleId()) { this.formError.set('Pilih satu role aktif.'); this.roleInput()?.nativeElement.focus(); return; }
    this.busy.set(true); this.trigger = document.activeElement as HTMLElement;
    try {
      const result = await this.access.request<Credentials>('users', { method: 'POST', body: { username: this.username().trim(), roleId: this.roleId() } });
      this.credential.set(result.data); this.showPassword.set(false); this.dialog()?.nativeElement.showModal();
    } catch (error) {
      if (error instanceof AccessFailure && error.status === 403) await this.denied('Pembuatan operator ditolak. Izin sesi diperbarui dan operasi tidak diulang.');
      else if (error instanceof AccessFailure && error.status === 409) { this.usernameError.set('Username sudah digunakan.'); this.usernameInput()?.nativeElement.focus(); }
      else if (error instanceof AccessFailure && error.status === 400) { this.formError.set('Role tidak lagi valid. Muat ulang role dan pilih kembali.'); this.roleInput()?.nativeElement.focus(); await this.loadRoles(); }
      else this.formError.set(error instanceof Error && error.message === 'NETWORK' ? 'Hasil tindakan belum dapat dipastikan. Jangan kirim ulang. Muat ulang daftar sebelum mencoba lagi.' : 'Operator tidak dapat dibuat. Periksa pilihan role dan coba lagi.');
    } finally { this.busy.set(false); }
  }
  protected async copyPassword(): Promise<void> { const password = this.credential()?.temporaryPassword; if (!password) return; try { await navigator.clipboard.writeText(password); this.announcement.set('Password sementara disalin.'); } catch { this.showPassword.set(true); this.announcement.set('Clipboard tidak tersedia. Password ditampilkan agar dapat dipilih manual.'); } }
  protected finish(): void { this.dialog()?.nativeElement.close(); void this.router.navigateByUrl(this.access.hasPermission('users.read') ? `/operators/${this.credential()?.id}` : '/operators/new'); }
  protected clearCredential(): void { this.credential.set(null); this.showPassword.set(false); this.trigger?.focus(); }
  private async denied(message: string): Promise<void> {
    this.formError.set(message);
    try {
      await this.access.refresh();
      if (!this.access.hasPermission('users.create') || !this.access.hasPermission('users.role.assign')) await this.router.navigateByUrl('/denied');
    } catch (error) {
      if (error instanceof AccessFailure && error.status === 401) await this.router.navigateByUrl('/login');
      else if (this.access.token()) await this.router.navigateByUrl('/access-error');
    }
  }
}
