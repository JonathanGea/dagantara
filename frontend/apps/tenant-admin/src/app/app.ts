import { AfterViewInit, Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { Title } from '@angular/platform-browser';
import { filter, fromEvent } from 'rxjs';
import { AppLayout } from './layout/app-layout';

interface Envelope<T> { success: boolean; data: T; meta?: { totalElements: number; totalPages: number; page: number }; }
interface LoginResult { accessToken: string; passwordChangeRequired: boolean; }
interface Staff { id: string; username: string; roleCode: string; status: 'ACTIVE' | 'INACTIVE' | 'ARCHIVED'; owner: boolean; }

@Component({
  selector: 'app-root',
  imports: [AppLayout],
  template: `
    @if (state() === 'loading') { <main class="auth-card" role="status">Memeriksa sesi toko…</main> }
    @if (state() === 'login') {
      <main class="auth-page"><section class="auth-card" aria-labelledby="auth-title">
        <p class="brand">Dagantara <span>· {{ storeName() }}</span></p><h1 id="auth-title">{{ storeName() === 'Toko' ? 'Masuk ke Admin Toko' : 'Masuk ke Admin ' + storeName() }}</h1>
        <form (submit)="login($event)" novalidate>
          <label>Username<input name="username" autocomplete="username" required [value]="username()" (input)="username.set(inputValue($event))"></label>
          <label>Password<div class="password-field"><input name="password" [type]="showLoginPassword() ? 'text' : 'password'" autocomplete="current-password" required [value]="password()" (input)="password.set(inputValue($event))"><button type="button" class="text-button" (click)="showLoginPassword.update(v => !v)">{{ showLoginPassword() ? 'Sembunyikan' : 'Tampilkan' }}</button></div></label>
          @if (error()) { <p class="error" role="alert">{{ error() }}</p> }
          <button class="primary-button" [disabled]="busy()">{{ busy() ? 'Memeriksa…' : 'Masuk' }}</button>
        </form><p class="help-link">Butuh bantuan? Hubungi Help Center</p>
      </section></main>
    }
    @if (state() === 'password') {
      <main class="auth-page"><section class="auth-card" aria-labelledby="password-title"><p class="brand">Dagantara · {{ storeName() }}</p><h1 id="password-title">Buat password baru</h1><p class="muted">Password sementara hanya memberi akses untuk mengganti password.</p>
        <form (submit)="changePassword($event)" novalidate>
          <p class="muted">Password sementara telah diverifikasi saat masuk. Buat password baru untuk mengaktifkan sesi biasa.</p>
          <label>Password baru<div class="password-field"><input name="newPassword" [type]="showNew() ? 'text' : 'password'" autocomplete="new-password" required [value]="newPassword()" (input)="newPassword.set(inputValue($event))"><button type="button" class="text-button" (click)="showNew.update(v => !v)">{{ showNew() ? 'Sembunyikan' : 'Tampilkan' }}</button></div></label>
          <label>Ulangi password baru<div class="password-field"><input name="confirmPassword" [type]="showConfirm() ? 'text' : 'password'" autocomplete="new-password" required [value]="confirmPassword()" (input)="confirmPassword.set(inputValue($event))"><button type="button" class="text-button" (click)="showConfirm.update(v => !v)">{{ showConfirm() ? 'Sembunyikan' : 'Tampilkan' }}</button></div></label>
          @if (error()) { <p class="error" role="alert">{{ error() }}</p> }
          <button class="primary-button" [disabled]="busy()">{{ busy() ? 'Menyimpan…' : 'Simpan password baru' }}</button>
        </form><button class="link-button" (click)="logout()">Kembali ke login</button>
      </section></main>
    }
    @if (state() === 'denied') { <main class="auth-page"><section class="auth-card"><h1>Akses ditolak</h1><p role="alert">Sesi ini tidak berlaku untuk URL toko ini. Masuk kembali melalui URL toko yang benar.</p><button class="primary-button" (click)="logout()">Ke login toko</button></section></main> }
    @if (state() === 'access-error') { <main class="auth-page"><section class="auth-card"><h1>Izin belum dapat dimuat</h1><p class="error" role="alert">{{ accessError() }}</p><p class="muted">Navigasi dan data akun ditahan sampai izin sesi berhasil diperiksa.</p><button class="primary-button" (click)="retryAccess()">Coba lagi</button><button class="link-button" (click)="logout()">Keluar</button></section></main> }
    @if (state() === 'app') {
      <app-layout [accessCodes]="permissions()" [storeName]="storeName()" [accountName]="username()">
      @if (canReadStaff()) { <section class="staff-page"><header><div><p class="eyebrow">Tim &amp; Akses</p><h1>Akun</h1><p class="muted">Akun di {{ storeName() }}</p></div></header>
        @if (listError()) { <p class="error" role="alert">{{ listError() }} <button class="link-button" (click)="loadStaff()">Coba lagi</button></p> }
        @if (loadingList()) { <p class="loading" role="status" aria-label="Memuat daftar akun">Memuat daftar akun…</p> }
        @if (!loadingList() && !listError() && staff().length === 0) { <p class="empty">Belum ada akun di toko ini</p> }
        @if (!loadingList() && !listError() && staff().length) { <div class="table-scroll" role="region" aria-label="Daftar akun staf" tabindex="0"><table><thead><tr><th>Nama</th><th>Username</th><th>Role aktif</th><th>Status</th><th>Perlindungan</th><th>Aksi</th></tr></thead><tbody>@for (person of staff(); track person.id) { <tr><td>{{ person.username }}</td><td>{{ person.username }}</td><td>{{ person.roleCode === 'TENANT_ADMIN' ? 'Admin Tenant' : person.roleCode }}</td><td>{{ person.status === 'ACTIVE' ? 'Aktif' : person.status === 'INACTIVE' ? 'Nonaktif' : 'Diarsipkan' }}</td><td>{{ person.owner ? 'Pemilik Tenant' : person.roleCode === 'TENANT_ADMIN' ? 'Admin Tenant' : '—' }}</td><td>—</td></tr> }</tbody></table></div><div class="pagination"><span class="muted">{{ total() }} akun · Halaman {{ page() + 1 }} dari {{ totalPages() }}</span><button class="link-button" [disabled]="page() === 0 || loadingList()" (click)="page.update(p => p - 1); loadStaff()">Sebelumnya</button><button class="link-button" [disabled]="page() + 1 >= totalPages() || loadingList()" (click)="page.update(p => p + 1); loadStaff()">Berikutnya</button></div> }
      </section> } @else { <section class="staff-page"><h2>Akses ditolak</h2><p role="alert">Izin users.read diperlukan untuk membuka daftar akun.</p></section> }
      </app-layout>
    }
  `,
  styles: [`
    :host{display:block;min-height:100dvh;color:var(--color-text);font:14px/1.5 system-ui,sans-serif}.auth-page{min-height:100dvh;display:grid;place-items:center;padding:24px;background:var(--color-page)}.auth-card{box-sizing:border-box;width:min(100%,440px);padding:32px;border:1px solid var(--color-border);border-radius:12px;background:var(--color-surface);box-shadow:0 8px 32px #0000000a}.brand{color:var(--color-primary);font-weight:700}.brand span{color:var(--color-text-muted)}h1{margin:8px 0 24px;font-size:26px;line-height:1.2}form{display:grid;gap:18px}label{display:grid;gap:7px;font-weight:600}input{box-sizing:border-box;width:100%;min-height:42px;padding:9px 11px;border:1px solid var(--color-border);border-radius:7px;background:var(--color-page);color:var(--color-text);font:inherit}.password-field{position:relative}.password-field input{padding-right:112px}.text-button{position:absolute;right:7px;top:5px;min-height:32px;border:0;background:transparent;color:var(--color-primary);cursor:pointer}.primary-button{min-height:44px;padding:10px 16px;border:0;border-radius:7px;background:var(--color-primary);color:var(--color-surface);font:inherit;font-weight:700;cursor:pointer}.primary-button:disabled{opacity:.6}.help-link,.link-button{display:inline-block;margin-top:18px;color:var(--color-primary)}.link-button{border:0;background:none;font:inherit;text-decoration:underline;cursor:pointer}.error{padding:10px;border-radius:7px;background:#b4231815;color:#b42318}.muted{color:var(--color-text-muted)}.staff-page{padding:32px clamp(16px,3.4vw,44px);background:var(--color-page);min-height:360px}.staff-page header{display:flex;align-items:end;justify-content:space-between;gap:20px;margin-bottom:24px}.staff-page h1{margin:0;font-size:28px}.eyebrow{margin:0;color:var(--color-text-muted)}.search{width:min(280px,45%)}.empty,.loading{padding:28px;border:1px solid var(--color-border);border-radius:8px;background:var(--color-surface)}.table-scroll{overflow:auto;border:1px solid var(--color-border);border-radius:8px;background:var(--color-surface)}table{width:100%;border-collapse:collapse;text-align:left}th,td{padding:13px 14px;border-bottom:1px solid var(--color-border);white-space:nowrap}th{background:var(--color-table-heading);font-size:12px;color:var(--color-text-muted)}.count{font-size:12px}@media(max-width:600px){.auth-card{padding:24px}.staff-page header{align-items:stretch;flex-direction:column}.search{width:auto}}
    input:focus-visible,button:focus-visible,a:focus-visible,.table-scroll:focus-visible{outline:2px solid var(--color-focus);outline-offset:2px}
  `],
})
export class App implements AfterViewInit {
  private readonly router = inject(Router);
  private readonly pageTitle = inject(Title);
  protected readonly state = signal<'loading' | 'login' | 'password' | 'app' | 'denied' | 'access-error'>('loading');
  protected readonly storeName = signal('Toko');
  protected readonly username = signal(''); protected readonly password = signal('');
  protected readonly newPassword = signal(''); protected readonly confirmPassword = signal(''); protected readonly error = signal(''); protected readonly busy = signal(false);
  protected readonly accessError = signal('Izin sesi gagal dimuat. Coba lagi.');
  protected readonly showLoginPassword = signal(false); protected readonly showNew = signal(false); protected readonly showConfirm = signal(false);
  protected readonly permissions = signal<string[]>([]); protected readonly staff = signal<Staff[]>([]); protected readonly canReadStaff = signal(false);
  protected readonly loadingList = signal(false); protected readonly listError = signal(''); protected readonly total = signal(0); protected readonly page = signal(0); protected readonly totalPages = signal(0);
  private token = ''; private changeRequired = false; private accessRequest = 0; private listRequest = 0;
  private readonly prefix = this.findPrefix(); private readonly tokenKey = `dagantara.ta.session:${location.host}:${this.prefix || 'direct'}`;
  constructor() {
    this.router.events.pipe(filter((event) => event instanceof NavigationEnd), takeUntilDestroyed()).subscribe(() => {
      if (this.state() === 'app' && this.token) void this.refreshAccess();
      else if (this.state() === 'login') this.scheduleAuthTitle('Masuk');
      else if (this.state() === 'password') this.scheduleAuthTitle('Buat password baru');
    });
    fromEvent(document, 'visibilitychange').pipe(
      filter(() => document.visibilityState === 'visible'), takeUntilDestroyed(),
    ).subscribe(() => {
      if (this.state() === 'app' && this.token) void this.refreshAccess();
    });
    const raw = sessionStorage.getItem(this.tokenKey);
    if (!raw) { this.state.set('login'); this.setPageTitle('Masuk'); return; }
    try {
      const saved = JSON.parse(raw) as { token: string; changeRequired: boolean; username?: string };
      this.token = saved.token; this.changeRequired = saved.changeRequired;
      if (saved.username) this.username.set(saved.username);
      if (this.changeRequired && !saved.username) { this.logout(); return; }
      if (this.changeRequired) { this.state.set('password'); this.setPageTitle('Buat password baru'); }
      else void this.loadAccess();
    } catch { this.logout(); }
  }
  ngAfterViewInit(): void {
    if (this.state() === 'login') this.scheduleAuthTitle('Masuk');
    else if (this.state() === 'password') this.scheduleAuthTitle('Buat password baru');
  }
  protected inputValue(event: Event): string { return (event.target as HTMLInputElement).value; }
  protected async login(event: Event): Promise<void> { event.preventDefault(); this.error.set(''); if (!this.username().trim() || !this.password()) { this.error.set('Lengkapi username dan password.'); (document.querySelector('[name="username"]') as HTMLInputElement | null)?.focus(); return; } this.busy.set(true); try { const result = await this.request<LoginResult>('auth/login', { method: 'POST', body: JSON.stringify({ username: this.username().trim(), password: this.password() }), auth: false }); this.token = result.accessToken; this.changeRequired = result.passwordChangeRequired; this.saveSession(); if (this.changeRequired) { this.state.set('password'); this.setPageTitle('Buat password baru'); } else await this.loadAccess(); } catch (e) { this.error.set(this.isServiceFailure(e) ? 'Tidak dapat menghubungi layanan. Coba lagi.' : 'Username atau password tidak valid.'); } finally { this.busy.set(false); } }
  protected async changePassword(event: Event): Promise<void> {
    event.preventDefault(); this.error.set('');
    if (!this.newPassword() || !this.confirmPassword()) { this.error.set('Lengkapi password baru dan konfirmasinya.'); return; }
    if (this.newPassword() !== this.confirmPassword()) { this.error.set('Ulangi password baru dengan nilai yang sama.'); (document.querySelector('[name="confirmPassword"]') as HTMLInputElement | null)?.focus(); return; }
    this.busy.set(true);
    const chosenPassword = this.newPassword();
    try {
      await this.request<void>('auth/password', { method: 'POST', body: JSON.stringify({ newPassword: chosenPassword }) });
    } catch (e) {
      this.error.set(this.isServiceFailure(e) ? 'Tidak dapat menghubungi layanan. Coba lagi.' : 'Password tidak dapat diganti. Pastikan password baru berbeda dan memenuhi aturan server.');
      this.busy.set(false); return;
    }
    this.changeRequired = false;
    try {
      const renewed = await this.request<LoginResult>('auth/login', { method: 'POST', body: JSON.stringify({ username: this.username().trim(), password: chosenPassword }), auth: false });
      if (renewed.passwordChangeRequired) throw new Error('PASSWORD_CHANGE_STILL_REQUIRED');
      this.token = renewed.accessToken; this.password.set(''); this.newPassword.set(''); this.confirmPassword.set(''); this.saveSession(); await this.loadAccess();
    } catch (e) {
      sessionStorage.removeItem(this.tokenKey); this.token = ''; this.state.set('login'); this.password.set(chosenPassword); this.setPageTitle('Masuk');
      this.error.set(e instanceof Error && e.message === 'PASSWORD_CHANGE_STILL_REQUIRED' ? 'Password berubah, tetapi sesi biasa belum tersedia. Masuk kembali atau hubungi Help Center.' : 'Password berubah. Silakan masuk kembali dengan password baru.');
    } finally { this.busy.set(false); }
  }
  protected logout(): void { sessionStorage.removeItem(this.tokenKey); this.accessRequest++; this.listRequest++; this.token = ''; this.changeRequired = false; this.permissions.set([]); this.canReadStaff.set(false); this.staff.set([]); this.total.set(0); this.totalPages.set(0); this.page.set(0); this.loadingList.set(false); this.listError.set(''); this.state.set('login'); this.error.set(''); this.password.set(''); this.newPassword.set(''); this.confirmPassword.set(''); this.setPageTitle('Masuk'); }
  protected async retryAccess(): Promise<void> { if (this.token) await this.refreshAccess(); }
  protected async loadStaff(): Promise<void> {
    if (!this.canReadStaff() || this.loadingList()) return;
    const token = this.token; const requestId = ++this.listRequest;
    this.loadingList.set(true); this.listError.set(''); this.staff.set([]);
    try {
      const params = new URLSearchParams({ page: String(this.page()), size: '20' });
      const response = await this.request<Staff[]>('tenant/users?' + params);
      if (token !== this.token || requestId !== this.listRequest) return;
      this.staff.set(response); const meta = this.lastMeta;
      this.total.set(meta?.totalElements ?? response.length); this.totalPages.set(meta?.totalPages ?? (response.length ? 1 : 0));
    } catch (e) {
      if (token !== this.token || requestId !== this.listRequest) return;
      if (e instanceof HttpFailure && e.status === 403) { this.staff.set([]); this.listError.set('Akses daftar akun ditolak.'); await this.refreshAccess(); }
      else if (e instanceof HttpFailure && e.status === 401) this.logout();
      else this.listError.set('Daftar akun gagal dimuat.');
    } finally { if (requestId === this.listRequest) this.loadingList.set(false); }
  }
  private lastMeta?: Envelope<unknown>['meta'];
  private async loadAccess(): Promise<void> {
    const token = this.token; const requestId = ++this.accessRequest;
    this.state.set('loading'); this.setPageTitle('Memeriksa sesi');
    try {
      const result = await this.request<{ permissionCodes: string[] }>('auth/access');
      if (token !== this.token || requestId !== this.accessRequest) return;
      this.permissions.set(result.permissionCodes ?? []); this.canReadStaff.set(this.permissions().includes('users.read'));
      this.state.set('app'); this.setPageTitle('Tenant Admin');
      if (this.canReadStaff()) { const target = `${this.prefix}/admin/tim-akses/staf`; if (this.router.url !== target) await this.router.navigateByUrl(target); await this.loadStaff(); }
    } catch (e) {
      if (token !== this.token || requestId !== this.accessRequest) return;
      if (e instanceof HttpFailure && e.status === 403) { this.permissions.set([]); this.staff.set([]); this.canReadStaff.set(false); this.state.set('denied'); this.setPageTitle('Akses ditolak'); }
      else if (e instanceof HttpFailure && e.status === 401) this.logout();
      else { this.permissions.set([]); this.staff.set([]); this.canReadStaff.set(false); this.accessError.set('Izin sesi gagal dimuat. Periksa koneksi lalu coba lagi.'); this.state.set('access-error'); this.setPageTitle('Izin gagal dimuat'); }
    }
  }
  private async refreshAccess(): Promise<void> {
    const token = this.token; const requestId = ++this.accessRequest;
    try {
      const result = await this.request<{ permissionCodes: string[] }>('auth/access');
      if (token !== this.token || requestId !== this.accessRequest || !['app', 'access-error'].includes(this.state())) return;
      this.permissions.set(result.permissionCodes ?? []); this.canReadStaff.set(this.permissions().includes('users.read'));
      this.state.set('app'); this.setPageTitle('Tenant Admin');
      if (!this.canReadStaff()) { this.listRequest++; this.staff.set([]); this.total.set(0); this.totalPages.set(0); this.loadingList.set(false); }
      else if (this.router.url.endsWith('/admin/tim-akses/staf')) await this.loadStaff();
    } catch (e) {
      if (token !== this.token || requestId !== this.accessRequest) return;
      if (e instanceof HttpFailure && e.status === 401) this.logout();
      else if (e instanceof HttpFailure && e.status === 403) { this.permissions.set([]); this.canReadStaff.set(false); this.staff.set([]); this.total.set(0); this.totalPages.set(0); this.state.set('denied'); this.setPageTitle('Akses ditolak'); }
      else { this.permissions.set([]); this.canReadStaff.set(false); this.staff.set([]); this.total.set(0); this.totalPages.set(0); this.loadingList.set(false); this.accessError.set('Izin sesi gagal dimuat. Periksa koneksi lalu coba lagi.'); this.state.set('access-error'); this.setPageTitle('Izin gagal dimuat'); }
    }
  }
  private async request<T>(path: string, options: { method?: string; body?: string; auth?: boolean } = {}): Promise<T> { let response: Response; try { response = await fetch(`${this.prefix}/api/v1/${path}`, { method: options.method ?? 'GET', headers: { ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...((options.auth ?? true) && this.token ? { Authorization: `Bearer ${this.token}` } : {}) }, body: options.body, cache: 'no-store' }); } catch { throw new Error('NETWORK'); } if (response.status === 401) { if (!path.endsWith('auth/login')) this.logout(); throw new HttpFailure(401); } if (!response.ok) throw new HttpFailure(response.status); if (response.status === 204) return undefined as T; const envelope = await response.json() as Envelope<T>; this.lastMeta = envelope.meta; return envelope.data; }
  private isServiceFailure(error: unknown): boolean { return error instanceof Error && (error.message === 'NETWORK' || error instanceof HttpFailure && error.status >= 500); }
  private setPageTitle(title: string): void { this.pageTitle.setTitle(`${title} | Dagantara`); }
  private scheduleAuthTitle(title: string): void { window.setTimeout(() => this.setPageTitle(title), 0); }
  private saveSession(): void { sessionStorage.setItem(this.tokenKey, JSON.stringify({ token: this.token, changeRequired: this.changeRequired, username: this.username().trim() })); }
  private findPrefix(): string { const parts = location.pathname.split('/').filter(Boolean); return parts[0] && parts[0] !== 'admin' ? `/${encodeURIComponent(parts[0])}` : ''; }
}
class HttpFailure extends Error { constructor(readonly status: number) { super(`HTTP ${status}`); } }
