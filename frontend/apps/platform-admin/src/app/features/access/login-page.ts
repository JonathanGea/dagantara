import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AccessFailure, PlatformAdminAccess } from '../../core/platform-admin-access';

interface LoginResult { accessToken: string; passwordChangeRequired: boolean; }

@Component({
  standalone: true,
  template: `
    <main class="auth-page"><section class="auth-card" aria-labelledby="login-title">
      <p class="brand"><span class="brand-mark" aria-hidden="true">D</span>Dagantara <span class="brand-context">Admin Platform</span></p>
      @if (!access.passwordChangeRequired()) {
        <h1 id="login-title">Masuk ke Admin Platform</h1>
        <p class="intro">Gunakan akun operator platform Anda untuk melanjutkan.</p>
        <form (submit)="login($event)" novalidate>
          <label for="username">Username</label>
          <input id="username" name="username" autocomplete="username" required [attr.aria-invalid]="submitted() && !username().trim()" [attr.aria-describedby]="submitted() && !username().trim() ? 'username-error' : null" [value]="username()" (input)="username.set(inputValue($event))">
          @if (submitted() && !username().trim()) { <small class="field-error" id="username-error">Masukkan username.</small> }
          <label for="password">Password</label>
          <div class="password-input"><input id="password" name="password" [type]="showPassword() ? 'text' : 'password'" autocomplete="current-password" required [attr.aria-invalid]="submitted() && !password()" [attr.aria-describedby]="submitted() && !password() ? 'password-error' : null" [value]="password()" (input)="password.set(inputValue($event))"><button type="button" class="reveal" [attr.aria-label]="showPassword() ? 'Sembunyikan password' : 'Tampilkan password'" (click)="showPassword.update(v => !v)">{{ showPassword() ? 'Sembunyikan' : 'Tampilkan' }}</button></div>
          @if (submitted() && !password()) { <small class="field-error" id="password-error">Masukkan password.</small> }
          @if (error()) { <p class="error" role="alert">{{ error() }}</p> }
          <button class="primary-button" [disabled]="busy()">{{ busy() ? 'Memeriksa…' : 'Masuk' }}</button>
        </form>
      } @else {
        <h1 id="login-title">Buat password baru</h1>
        <p class="intro">Password sementara hanya mengizinkan penggantian password sebelum Anda mengakses operator.</p>
        <form (submit)="changePassword($event)" novalidate>
          <label for="new-password">Password baru</label>
          <input id="new-password" name="newPassword" type="password" autocomplete="new-password" required [value]="newPassword()" (input)="newPassword.set(inputValue($event))">
          <label for="confirm-password">Ulangi password baru</label>
          <input id="confirm-password" name="confirmPassword" type="password" autocomplete="new-password" required [value]="confirmPassword()" (input)="confirmPassword.set(inputValue($event))">
          @if (error()) { <p class="error" role="alert">{{ error() }}</p> }
          <button class="primary-button" [disabled]="busy()">{{ busy() ? 'Menyimpan…' : 'Simpan password baru' }}</button>
          <button type="button" class="secondary-button" (click)="logout()">Kembali ke login</button>
        </form>
      }
      <p class="auth-foot">Akses khusus untuk operator Dagantara.</p>
    </section></main>
  `,
  styles: [`
    :host{display:block;min-height:100dvh;color:var(--pa-text);font:14px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif}.auth-page{display:grid;min-height:100dvh;place-items:center;padding:24px;background:radial-gradient(ellipse at 50% 0%,var(--pa-login-glow),transparent 58%),var(--pa-page)}.auth-card{box-sizing:border-box;width:min(100%,440px);padding:34px;border:1px solid var(--pa-border);border-radius:14px;background:var(--pa-surface);box-shadow:0 16px 52px var(--pa-shadow)}.brand{display:flex;align-items:center;gap:10px;margin:0 0 23px;color:var(--pa-text);font-size:14px;font-weight:750}.brand-mark{display:grid;width:32px;height:32px;place-items:center;border-radius:9px;background:var(--pa-primary);color:white;font-size:17px}.brand-context{margin-left:auto;color:var(--pa-muted);font-size:12px;font-weight:550}h1{margin:0 0 8px;font-size:25px;letter-spacing:-.025em;line-height:1.25}.intro{margin:0 0 24px;color:var(--pa-muted)}form{display:grid;gap:9px}label{margin-top:7px;font-weight:650}input{box-sizing:border-box;width:100%;min-height:44px;padding:10px 12px;border:1px solid var(--pa-border);border-radius:8px;background:var(--pa-field);color:var(--pa-text);font:inherit}.password-input{position:relative}.password-input input{padding-right:98px}.reveal{position:absolute;top:5px;right:6px;min-height:34px;padding:5px 8px;border:0;border-radius:5px;background:transparent;color:var(--pa-primary);font:inherit;font-size:12px;font-weight:650;cursor:pointer}.primary-button,.secondary-button{min-height:44px;padding:10px 14px;border:1px solid transparent;border-radius:8px;font:inherit;font-weight:700;cursor:pointer}.primary-button{margin-top:9px;background:var(--pa-primary);color:#fff}.primary-button:disabled{opacity:.6;cursor:wait}.secondary-button{background:transparent;border-color:var(--pa-border);color:var(--pa-text)}.error,.field-error{color:var(--pa-danger)}.error{margin:3px 0 0;padding:10px 11px;border-radius:7px;background:var(--pa-danger-soft)}.field-error{margin-top:-7px;font-size:12px}.auth-foot{margin:22px 0 0;padding-top:16px;border-top:1px solid var(--pa-border);color:var(--pa-muted);font-size:12px}input:focus-visible,button:focus-visible{outline:2px solid var(--pa-focus);outline-offset:2px}@media(max-width:480px){.auth-card{padding:26px 21px}.brand-context{max-width:110px;text-align:right}}
  `],
})
export class LoginPage {
  protected readonly access = inject(PlatformAdminAccess);
  private readonly router = inject(Router);
  protected readonly username = signal(this.access.username());
  protected readonly password = signal('');
  protected readonly newPassword = signal('');
  protected readonly confirmPassword = signal('');
  protected readonly showPassword = signal(false);
  protected readonly submitted = signal(false);
  protected readonly busy = signal(false);
  protected readonly error = signal('');

  protected inputValue(event: Event): string { return (event.target as HTMLInputElement).value; }

  protected async login(event: Event): Promise<void> {
    event.preventDefault(); this.submitted.set(true); this.error.set('');
    if (!this.username().trim() || !this.password()) {
      document.querySelector<HTMLInputElement>(!this.username().trim() ? '#username' : '#password')?.focus();
      return;
    }
    this.busy.set(true);
    try {
      const result = await this.access.request<LoginResult>('auth/login', { method: 'POST', auth: false, body: { username: this.username().trim(), password: this.password() } });
      this.access.startSession(result.data.accessToken, this.username().trim(), result.data.passwordChangeRequired);
      this.password.set('');
      if (result.data.passwordChangeRequired) return;
      await this.access.refresh();
      await this.router.navigateByUrl(this.destination());
    } catch (error) {
      if (error instanceof AccessFailure && error.status === 401) {
        this.password.set('');
        this.submitted.set(false);
        this.error.set('Username atau password tidak valid.');
      } else if (error instanceof Error && error.message === 'NETWORK' || error instanceof AccessFailure && error.status >= 500) {
        this.error.set('Tidak dapat menghubungi layanan. Coba lagi.');
      } else if (error instanceof AccessFailure && error.status === 403) {
        await this.router.navigateByUrl('/denied');
      } else if (this.access.token()) {
        await this.router.navigateByUrl('/access-error');
      } else this.error.set('Username atau password tidak valid.');
    } finally { this.busy.set(false); }
  }

  protected async changePassword(event: Event): Promise<void> {
    event.preventDefault(); this.error.set('');
    if (!this.newPassword() || this.newPassword() !== this.confirmPassword()) {
      this.error.set(this.newPassword() ? 'Ulangi password baru dengan nilai yang sama.' : 'Masukkan password baru.');
      return;
    }
    this.busy.set(true);
    const password = this.newPassword();
    try {
      await this.access.request<void>('auth/password', { method: 'POST', body: { newPassword: password } });
      this.access.markPasswordChanged();
      this.password.set(password);
      const login = await this.access.request<LoginResult>('auth/login', { method: 'POST', auth: false, body: { username: this.access.username(), password } });
      this.access.startSession(login.data.accessToken, this.access.username(), login.data.passwordChangeRequired);
      this.newPassword.set(''); this.confirmPassword.set(''); this.password.set('');
      await this.access.refresh();
      await this.router.navigateByUrl(this.destination());
    } catch (error) {
      this.error.set(error instanceof Error && error.message === 'NETWORK' ? 'Tidak dapat menghubungi layanan. Coba lagi.' : 'Password tidak dapat diganti. Periksa syarat password lalu coba lagi.');
    } finally { this.busy.set(false); }
  }

  protected logout(): void { this.access.clearSession(); this.password.set(''); this.newPassword.set(''); this.confirmPassword.set(''); this.error.set(''); }

  private destination(): string {
    if (this.access.hasPermission('users.read')) return '/operators';
    if (this.access.hasPermission('users.create') && this.access.hasPermission('users.role.assign')) return '/operators/new';
    if (['users.create', 'users.role.assign', 'roles.create', 'roles.permissions.update'].some(code => this.access.hasPermission(code))) return '/roles';
    if (this.access.hasPermission('tenants.admins.password.reset')) return '/help-center';
    return '/denied';
  }
}
