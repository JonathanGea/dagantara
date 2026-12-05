import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { AccessRequestFailure, TenantAdminAccess } from '../../core/tenant-admin-access';

interface StoreSettings {
  tenantName: string;
  displayName: string | null;
  publicWhatsapp: string | null;
  publicEmail: string | null;
  logoUrl: string | null;
}

type LogoAction = 'KEEP' | 'REPLACE' | 'REMOVE';

@Component({
  templateUrl: './store-identity-page.html',
  styleUrl: './store-identity-page.css',
})
export class StoreIdentityPage {
  protected readonly access = inject(TenantAdminAccess);
  protected readonly settings = signal<StoreSettings | null>(null);
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly accessDenied = signal(false);
  protected readonly error = signal('');
  protected readonly notice = signal('');
  protected readonly displayName = signal('');
  protected readonly whatsapp = signal('');
  protected readonly email = signal('');
  protected readonly logoAction = signal<LogoAction>('KEEP');
  protected readonly selectedFile = signal<File | null>(null);
  protected readonly localPreview = signal('');
  protected readonly logoError = signal('');
  protected readonly nameError = signal('');
  protected readonly whatsappError = signal('');
  protected readonly emailError = signal('');
  protected readonly confirmRemove = signal(false);
  protected readonly logoLoadError = signal(false);
  protected readonly dirty = computed(() => {
    const saved = this.settings();
    if (!saved) return false;
    return this.displayName().trim() !== (saved.displayName ?? '')
      || this.whatsapp().trim() !== (saved.publicWhatsapp ?? '')
      || this.email().trim() !== (saved.publicEmail ?? '')
      || this.logoAction() !== 'KEEP'
      || this.selectedFile() !== null;
  });
  protected readonly logoPreview = computed(() => this.localPreview() || (this.logoAction() === 'KEEP' && !this.logoLoadError() ? this.settings()?.logoUrl ?? '' : ''));

  constructor() {
    effect(() => {
      const state = this.access.permissionState();
      if (state === 'ready') {
        if (this.access.hasPermission('store_settings.manage')) untracked(() => void this.load());
        else { this.accessDenied.set(true); this.loading.set(false); }
      } else if (state === 'denied') {
        this.accessDenied.set(true);
        this.loading.set(false);
      }
    });
  }

  protected value(event: Event): string { return (event.target as HTMLInputElement).value; }

  protected async onFileSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;
    this.logoError.set('');
    this.notice.set('');
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      this.logoError.set('Pilih gambar PNG, JPEG, atau WebP.');
      input.value = '';
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      this.logoError.set('Ukuran logo maksimum 2 MiB.');
      input.value = '';
      return;
    }
    this.clearErrors();
    this.selectedFile.set(file);
    this.logoAction.set('REPLACE');
    this.confirmRemove.set(false);
    this.localPreview.set(await this.readPreview(file));
  }

  protected cancelFile(): void {
    this.selectedFile.set(null);
    this.localPreview.set('');
    this.logoAction.set('KEEP');
    this.logoError.set('');
    this.clearFileInput();
  }

  protected requestRemove(): void { this.confirmRemove.set(true); }
  protected cancelRemove(): void { this.confirmRemove.set(false); }
  protected confirmLogoRemoval(): void {
    this.selectedFile.set(null);
    this.localPreview.set('');
    this.logoAction.set('REMOVE');
    this.confirmRemove.set(false);
    this.logoLoadError.set(false);
    this.clearFileInput();
  }
  protected undoRemove(): void { this.logoAction.set('KEEP'); this.logoLoadError.set(false); }
  protected onLogoError(): void { this.logoLoadError.set(true); }

  protected cancelChanges(): void {
    const saved = this.settings();
    if (!saved || this.saving()) return;
    this.displayName.set(saved.displayName ?? '');
    this.whatsapp.set(saved.publicWhatsapp ?? '');
    this.email.set(saved.publicEmail ?? '');
    this.logoAction.set('KEEP');
    this.selectedFile.set(null);
    this.localPreview.set('');
    this.logoError.set('');
    this.notice.set('');
    this.error.set('');
    this.confirmRemove.set(false);
    this.logoLoadError.set(false);
    this.clearErrors();
    this.clearFileInput();
  }

  protected async submit(event: Event): Promise<void> {
    event.preventDefault();
    this.error.set('');
    this.notice.set('');
    this.clearErrors();
    const displayName = this.displayName().trim();
    const whatsapp = this.whatsapp().trim();
    const email = this.email().trim();
    if (displayName.length > 255) this.nameError.set('Nama tampilan maksimal 255 karakter.');
    if (whatsapp && !/^\+[1-9]\d{6,14}$/.test(whatsapp)) this.whatsappError.set('Gunakan format internasional, misalnya +6281234567890.');
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) this.emailError.set('Masukkan satu alamat email yang valid.');
    if (this.selectedFile() && (this.selectedFile()!.size > 2 * 1024 * 1024 || !['image/png', 'image/jpeg', 'image/webp'].includes(this.selectedFile()!.type))) {
      this.logoError.set(this.selectedFile()!.size > 2 * 1024 * 1024 ? 'Ukuran logo maksimum 2 MiB.' : 'Pilih gambar PNG, JPEG, atau WebP.');
    }
    if (this.nameError() || this.whatsappError() || this.emailError() || this.logoError()) {
      this.error.set('Periksa isian yang ditandai. Perubahan belum disimpan.');
      return;
    }

    const body = new FormData();
    body.append('settings', new Blob([JSON.stringify({
      displayName: displayName || null,
      publicWhatsapp: whatsapp || null,
      publicEmail: email || null,
      logoAction: this.logoAction(),
    })], { type: 'application/json' }));
    if (this.logoAction() === 'REPLACE' && this.selectedFile()) body.append('logo', this.selectedFile()!);

    this.saving.set(true);
    try {
      const response = await fetch(this.apiUrl(), {
        method: 'PUT',
        headers: { Authorization: `Bearer ${this.access.authorizationToken}` },
        body,
        cache: 'no-store',
      });
      if (response.status === 401) {
        this.access.unauthorized.next();
        throw new AccessRequestFailure(401);
      }
      if (!response.ok) throw await this.readFailure(response);
      const envelope = await response.json() as { data: StoreSettings };
      this.applySettings(envelope.data);
      this.notice.set('Identitas toko berhasil disimpan.');
    } catch (failure) {
      if (failure instanceof AccessRequestFailure && failure.status === 403) {
        this.accessDenied.set(true);
        this.settings.set(null);
      } else if (!(failure instanceof AccessRequestFailure && failure.status === 401)) {
        this.error.set(failure instanceof AccessRequestFailure && failure.detail ? failure.detail : 'Perubahan belum tersimpan. Coba lagi.');
      }
    } finally {
      this.saving.set(false);
    }
  }

  protected async reload(): Promise<void> { this.error.set(''); await this.load(); }

  private async load(): Promise<void> {
    if (!this.access.hasPermission('store_settings.manage')) return;
    this.loading.set(true);
    this.accessDenied.set(false);
    this.error.set('');
    try {
      const result = await this.access.request<StoreSettings>('store-settings');
      this.applySettings(result.data);
    } catch (failure) {
      if (failure instanceof AccessRequestFailure && failure.status === 403) this.accessDenied.set(true);
      else this.error.set('Pengaturan toko tidak dapat dimuat. Coba lagi.');
    } finally { this.loading.set(false); }
  }

  private applySettings(value: StoreSettings): void {
    this.settings.set(value);
    this.displayName.set(value.displayName ?? '');
    this.whatsapp.set(value.publicWhatsapp ?? '');
    this.email.set(value.publicEmail ?? '');
    this.logoAction.set('KEEP');
    this.selectedFile.set(null);
    this.localPreview.set('');
    this.logoLoadError.set(false);
    this.confirmRemove.set(false);
    this.clearFileInput();
    this.clearErrors();
  }

  private async readFailure(response: Response): Promise<AccessRequestFailure> {
    let detail = '';
    try {
      const problem = await response.json() as { detail?: string; title?: string; errors?: Record<string, string | string[]> };
      const errors = problem.errors ?? {};
      for (const [field, messages] of Object.entries(errors)) {
        const message = Array.isArray(messages) ? messages[0] : messages;
        if (/displayName/i.test(field)) this.nameError.set(message);
        else if (/whatsapp/i.test(field)) this.whatsappError.set(message);
        else if (/email/i.test(field)) this.emailError.set(message);
        else if (/logo|file/i.test(field)) this.logoError.set(message);
      }
      detail = problem.detail?.trim() || problem.title?.trim() || '';
    } catch { /* The status remains available even when the response has no JSON body. */ }
    if (response.status === 400) detail ||= 'Periksa kembali nama, kontak, dan logo toko.';
    if (response.status === 413) { this.logoError.set('Ukuran logo maksimum 2 MiB.'); detail ||= 'Logo melebihi ukuran maksimum 2 MiB.'; }
    return new AccessRequestFailure(response.status, detail);
  }

  private apiUrl(): string {
    const parts = location.pathname.split('/').filter(Boolean);
    const prefix = parts[0] && parts[0] !== 'admin' ? `/${encodeURIComponent(parts[0])}` : '';
    return `${prefix}/api/v1/store-settings`;
  }

  private readPreview(file: File): Promise<string> {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
      reader.onerror = () => { this.logoError.set('Pratinjau logo tidak dapat dibaca. Coba pilih file lain.'); resolve(''); };
      reader.readAsDataURL(file);
    });
  }

  private clearErrors(): void { this.nameError.set(''); this.whatsappError.set(''); this.emailError.set(''); }
  private clearFileInput(): void { const input = document.querySelector<HTMLInputElement>('#store-logo-file'); if (input) input.value = ''; }
}
