import { Component, ElementRef, effect, forwardRef, inject, input, output, signal, viewChild } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AccessFailure, PlatformAdminAccess } from '../../core/platform-admin-access';
import { PlatformShell } from '../../layout/platform-shell';

type ApplicationStatus = 'IN_REVIEW' | 'CLOSED' | 'PROVISIONED';
interface TenantApplication { id: string; storeName: string; phoneNumber: string; proposedDomain: string; status: ApplicationStatus; tenantId: string | null; }
interface ProvisioningResult { tenantId: string; ownerId: string; ownerUsername: string; loginUrl: string; temporaryPassword: string; }
interface Submission { id: string; status: 'IN_REVIEW'; }
interface PageMeta { page: number; size: number; totalElements: number; totalPages: number; first: boolean; last: boolean; }

const DOMAIN_PATTERN = /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)(?:\.(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?))+$/i;
function validDomain(value: string): boolean { return DOMAIN_PATTERN.test(value.trim()); }
function statusLabel(status: ApplicationStatus): string { return status === 'IN_REVIEW' ? 'Dalam peninjauan' : status === 'CLOSED' ? 'Ditutup' : 'Selesai'; }
function messageFor(error: unknown, action: string): string {
  if (error instanceof Error && error.message === 'NETWORK') return `Hasil ${action} belum dapat dikonfirmasi. Periksa data terbaru sebelum mencoba lagi.`;
  if (error instanceof AccessFailure && error.status === 409 && error.code === 'LOGIN_URL_IN_USE') return 'URL ini sudah digunakan. Sepakati alamat lain dengan pemilik.';
  if (error instanceof AccessFailure && error.status === 409 && error.code === 'APPLICATION_NOT_IN_REVIEW') return 'Status pengajuan sudah berubah. Detail akan dimuat ulang.';
  if (error instanceof AccessFailure && error.status === 403) return 'Aksi ditolak. Izin sesi telah diperiksa ulang dan aksi tidak diulang.';
  return `Tidak dapat ${action}. Periksa kembali isian lalu coba lagi.`;
}

@Component({
  standalone: true,
  imports: [],
  template: `
    <main class="public-onboarding">
      <header class="public-brand"><span class="public-mark" aria-hidden="true">D</span><strong>Dagantara</strong></header>
      @if (submitted(); as result) {
        <section class="public-card success-card" aria-labelledby="received-title">
          <p class="eyebrow">PENGAJUAN TOKO</p><h1 id="received-title" #pageHeading tabindex="-1">Pengajuan diterima</h1>
          <p>Terima kasih. Tim Dagantara akan menghubungi Anda melalui nomor HP yang dicantumkan untuk menyepakati alamat toko.</p>
          <dl class="receipt"><div><dt>Nomor pengajuan</dt><dd>{{ result.id }}</dd></div><div><dt>Status</dt><dd><span class="status-pill">Dalam peninjauan</span></dd></div></dl>
          <p class="hint">Pengajuan ini belum memberi akses ke toko. Simpan nomor pengajuan sebagai referensi saat tim Dagantara menghubungi Anda.</p>
        </section>
      } @else {
        <section class="public-card" aria-labelledby="apply-title">
          <p class="eyebrow">MULAI BERJUALAN</p><h1 id="apply-title" #pageHeading tabindex="-1">Ajukan toko</h1>
          <p class="public-intro">Isi informasi toko Anda. Tim Dagantara akan menghubungi melalui nomor HP untuk menyepakati alamat toko.</p>
          <form (submit)="submit($event)" novalidate>
            <div class="field"><label for="public-store">Nama toko</label><input #storeField id="public-store" maxlength="255" autocomplete="organization" [value]="storeName()" (input)="storeName.set(read($event)); clearError('storeName')" [attr.aria-invalid]="errors()['storeName'] ? 'true' : null" [attr.aria-describedby]="errors()['storeName'] ? 'store-error' : 'store-hint'"><p id="store-hint" class="hint">Nama yang akan digunakan pelanggan untuk mengenali toko Anda.</p>@if(errors()['storeName']){<p id="store-error" class="field-error">{{errors()['storeName']}}</p>}</div>
            <div class="field"><label for="public-phone">Nomor HP</label><input #phoneField id="public-phone" type="tel" maxlength="32" autocomplete="tel" [value]="phoneNumber()" (input)="phoneNumber.set(read($event)); clearError('phoneNumber')" [attr.aria-invalid]="errors()['phoneNumber'] ? 'true' : null" [attr.aria-describedby]="errors()['phoneNumber'] ? 'phone-error' : 'phone-hint'"><p id="phone-hint" class="hint">Gunakan nomor yang aktif agar tim kami dapat menghubungi Anda.</p>@if(errors()['phoneNumber']){<p id="phone-error" class="field-error">{{errors()['phoneNumber']}}</p>}</div>
            <div class="field"><label for="public-domain">Usulan domain</label><input #domainField id="public-domain" maxlength="253" inputmode="url" autocapitalize="none" placeholder="tokomawar.example" [value]="proposedDomain()" (input)="proposedDomain.set(read($event)); clearError('proposedDomain')" [attr.aria-invalid]="errors()['proposedDomain'] ? 'true' : null" [attr.aria-describedby]="errors()['proposedDomain'] ? 'domain-error' : 'domain-hint'"><p id="domain-hint" class="hint">Masukkan nama host saja, tanpa https://, port, atau jalur. Ini usulan yang akan dibahas bersama operator.</p>@if(errors()['proposedDomain']){<p id="domain-error" class="field-error">{{errors()['proposedDomain']}}</p>}</div>
            @if(error()){<p class="error-panel" role="alert">{{error()}}</p>}
            <button class="primary-button wide-button" [disabled]="busy()">{{busy() ? 'Mengirim…' : 'Kirim pengajuan'}}</button>
            @if(uncertain()){<p class="uncertain-note" role="alert">Pengiriman belum dapat dikonfirmasi. Mengirim ulang dapat membuat pengajuan kedua. Pastikan koneksi stabil dan pilih kirim lagi hanya bila Anda yakin.</p>}
          </form>
          <p class="public-footer">Dengan mengirim pengajuan, Anda meminta tim Dagantara menghubungi Anda tentang pembukaan toko.</p>
        </section>
      }
    </main>
    <p class="sr-only" role="status" aria-live="polite">{{announcement()}}</p>
  `,
  styleUrl: './tenant-onboarding.css',
})
export class PublicTenantApplicationPage {
  private readonly access = inject(PlatformAdminAccess);
  protected readonly storeName = signal(''); protected readonly phoneNumber = signal(''); protected readonly proposedDomain = signal('');
  protected readonly errors = signal<Record<string, string>>({}); protected readonly error = signal(''); protected readonly busy = signal(false);
  protected readonly uncertain = signal(false); protected readonly submitted = signal<Submission | null>(null); protected readonly announcement = signal('');
  private readonly storeInput = viewChild<ElementRef<HTMLInputElement>>('storeField'); private readonly phoneInput = viewChild<ElementRef<HTMLInputElement>>('phoneField'); private readonly domainInput = viewChild<ElementRef<HTMLInputElement>>('domainField'); private readonly heading = viewChild<ElementRef<HTMLElement>>('pageHeading');
  protected read(event: Event): string { return (event.target as HTMLInputElement).value; }
  protected clearError(field: string): void { this.errors.update(current => { const next = { ...current }; delete next[field]; return next; }); this.error.set(''); this.uncertain.set(false); }
  protected async submit(event: Event): Promise<void> {
    event.preventDefault(); if (this.busy()) return;
    const errors: Record<string, string> = {};
    if (!this.storeName().trim()) errors['storeName']= 'Masukkan nama toko.'; else if (this.storeName().trim().length > 255) errors['storeName']= 'Nama toko maksimal 255 karakter.';
    if (!this.phoneNumber().trim()) errors['phoneNumber']= 'Masukkan nomor HP.'; else if (this.phoneNumber().trim().length > 32) errors['phoneNumber']= 'Nomor HP maksimal 32 karakter.';
    if (!this.proposedDomain().trim()) errors['proposedDomain']= 'Masukkan usulan domain.'; else if (!validDomain(this.proposedDomain())) errors['proposedDomain']= 'Masukkan hostname saja, misalnya tokomawar.example.';
    this.errors.set(errors); this.error.set(''); this.uncertain.set(false);
    const first = Object.keys(errors)[0]; if (first) { ({ storeName: this.storeInput, phoneNumber: this.phoneInput, proposedDomain: this.domainInput } as Record<string, typeof this.storeInput>)[first]?.()?.nativeElement.focus(); return; }
    this.busy.set(true); this.announcement.set('Mengirim pengajuan.');
    try {
      const response = await this.access.request<Submission>('tenant-applications', { method: 'POST', auth: false, body: { storeName: this.storeName().trim(), phoneNumber: this.phoneNumber().trim(), proposedDomain: this.proposedDomain().trim() } });
      this.submitted.set(response.data); this.storeName.set(''); this.phoneNumber.set(''); this.proposedDomain.set(''); this.announcement.set('Pengajuan diterima.');
      window.setTimeout(() => this.heading()?.nativeElement.focus(), 0);
    } catch (e) {
      this.uncertain.set(e instanceof Error && e.message === 'NETWORK');
      this.error.set(this.uncertain() ? '' : 'Pengajuan tidak dapat dikirim. Periksa isian dan coba lagi.');
      this.announcement.set(this.uncertain() ? 'Pengiriman belum dapat dikonfirmasi.' : 'Pengajuan gagal dikirim.');
    } finally { this.busy.set(false); }
  }
}

@Component({
  standalone: true, imports: [PlatformShell, RouterLink],
  template: `
    <pa-shell [username]="access.username()">
      <section class="page-heading"><div><p class="eyebrow">Platform / Toko</p><h1>Pengajuan toko</h1><p class="description">Tinjau pengajuan publik atau mulai penyiapan toko bersama pemilik.</p></div><a class="primary-link" routerLink="/pengajuan-toko/onboarding-langsung">Onboarding langsung</a></section>
      <section class="table-card" aria-labelledby="applications-title"><div class="card-heading"><div><h2 id="applications-title">Daftar pengajuan toko</h2><p>{{ totalLabel() }}</p></div><button class="quiet-button" [disabled]="busy()" (click)="load(page())">Muat ulang</button></div>
        @if(busy()&&!loaded()){<div class="loading" role="status" aria-label="Memuat pengajuan"><span></span><span></span><span></span></div>}
        @else if(error()){<div class="state-panel" role="alert"><strong>Daftar pengajuan gagal dimuat</strong><p>{{error()}}</p><button class="primary-button" [disabled]="busy()" (click)="load(page())">Coba lagi</button></div>}
        @else if(!items().length){<div class="state-panel"><strong>Belum ada pengajuan toko</strong><p>Anda tetap dapat menyiapkan toko langsung bersama pemilik.</p><a class="primary-link" routerLink="/pengajuan-toko/onboarding-langsung">Onboarding langsung</a></div>}
        @else {<div class="table-region" role="region" aria-label="Daftar pengajuan toko" tabindex="0"><table><caption class="sr-only">Daftar pengajuan toko Dagantara</caption><thead><tr><th scope="col">Nama toko</th><th scope="col">Usulan domain</th><th scope="col">Status</th><th scope="col">Aksi</th></tr></thead><tbody>@for(item of items();track item.id){<tr><td class="username">{{item.storeName}}</td><td>{{item.proposedDomain}}</td><td><span class="status-pill" [class.status-closed]="item.status==='CLOSED'" [class.status-done]="item.status==='PROVISIONED'">{{label(item.status)}}</span></td><td><a class="detail-link" [routerLink]="['/pengajuan-toko',item.id]" [queryParams]="{page:page()}">Detail <span aria-hidden="true">→</span></a></td></tr>}</tbody></table></div>
          <div class="pagination"><span>Halaman {{page()+1}} dari {{totalPages()}}</span><div><button class="quiet-button" [disabled]="pagination()?.first!==false||busy()" (click)="load(page()-1)">Sebelumnya</button><button class="quiet-button" [disabled]="pagination()?.last!==false||busy()" (click)="load(page()+1)">Berikutnya</button></div></div>}
        @if(busy()&&loaded()&&!error()){<p class="updating" role="status">Memperbarui daftar pengajuan…</p>}
        <p class="sr-only" role="status" aria-live="polite">{{announcement()}}</p>
      </section>
    </pa-shell>
  `, styleUrl: './tenant-onboarding.css',
})
export class TenantApplicationListPage {
  protected readonly access = inject(PlatformAdminAccess); private readonly router = inject(Router); private readonly route = inject(ActivatedRoute);
  protected readonly items = signal<TenantApplication[]>([]); protected readonly pagination = signal<PageMeta | null>(null); protected readonly page = signal(0);
  protected readonly busy = signal(false); protected readonly loaded = signal(false); protected readonly error = signal(''); protected readonly announcement = signal('');
  constructor() { const requested = Number(this.route.snapshot.queryParamMap.get('page') ?? 0); void this.load(Number.isFinite(requested) && requested > 0 ? requested : 0); }
  protected label(status: ApplicationStatus): string { return statusLabel(status); }
  protected totalPages(): number { return Math.max(1, this.pagination()?.totalPages ?? 1); }
  protected totalLabel(): string { const total = this.pagination()?.totalElements; return total === undefined ? 'Pengajuan terbaru ditampilkan lebih dahulu.' : `${total} pengajuan`; }
  protected async load(page: number): Promise<void> {
    this.page.set(Math.max(0,page)); this.busy.set(true); this.error.set(''); this.announcement.set('Memuat daftar pengajuan.');
    try { const result = await this.access.request<TenantApplication[]>(`tenant-applications?page=${this.page()}&size=20`); this.items.set(result.data ?? []); this.pagination.set(result.meta ?? null); this.loaded.set(true); this.announcement.set(`${result.meta?.totalElements ?? result.data.length} pengajuan ditemukan.`); }
    catch (e) { if (e instanceof AccessFailure && e.status === 403) { await this.permissionDenied(); } else if (!(e instanceof AccessFailure && e.status === 401)) this.error.set(e instanceof Error && e.message === 'NETWORK' ? 'Tidak dapat menghubungi layanan. Coba lagi.' : 'Terjadi kendala saat mengambil daftar.'); }
    finally { this.busy.set(false); }
  }
  private async permissionDenied(): Promise<void> { this.items.set([]); try { await this.access.refresh(); if (!this.access.hasPermission('tenants.provision')) await this.router.navigateByUrl('/denied'); else this.error.set('Akses ke pengajuan ditolak. Operasi tidak diulang.'); } catch { if (!this.access.token()) await this.router.navigateByUrl('/login'); else await this.router.navigateByUrl('/access-error'); } }
}

@Component({
  standalone: true, imports: [PlatformShell, RouterLink, forwardRef(() => TenantProvisioningForm), forwardRef(() => ProvisioningResultPanel)],
  template: `
    <pa-shell [username]="access.username()">
      @if (credential(); as result) { <app-provisioning-result [credential]="result" (finished)="finish()" /> }
      @else { <a class="back-link" routerLink="/pengajuan-toko">← Kembali ke pengajuan</a><section class="page-heading"><div><p class="eyebrow">Platform / Pengajuan toko</p><h1>Onboarding langsung</h1><p class="description">Siapkan toko setelah nama toko, nomor HP, dan URL login disepakati dengan pemilik.</p></div></section><app-tenant-provisioning-form [direct]="true" (completed)="credential.set($event)" (cancelled)="finish()" /> }
    </pa-shell>
  `, styleUrl: './tenant-onboarding.css',
})
export class TenantProvisioningPage {
  protected readonly access = inject(PlatformAdminAccess); protected readonly credential = signal<ProvisioningResult | null>(null); private readonly router = inject(Router);
  protected finish(): void { this.credential.set(null); void this.router.navigateByUrl('/pengajuan-toko'); }
}

@Component({
  standalone: true, imports: [PlatformShell, RouterLink, forwardRef(() => TenantProvisioningForm), forwardRef(() => ProvisioningResultPanel)],
  template: `
    <pa-shell [username]="access.username()">
      @if (credential(); as result) { <app-provisioning-result [credential]="result" (finished)="finishProvisioning()" /> }
      @else if (busy()) { <p class="detail-loading" role="status">Memuat detail…</p> }
      @else if (error() === 'NOT_FOUND') { <section class="state-panel"><h1>Pengajuan tidak ditemukan</h1><p>Periksa tautan atau kembali ke daftar pengajuan.</p><a class="primary-link" [routerLink]="backUrl()" [queryParams]="backParams()">Kembali ke pengajuan</a></section> }
      @else if (loadError()) { <section class="state-panel" role="alert"><strong>Detail pengajuan gagal dimuat</strong><p>{{loadError()}}</p><button class="primary-button" (click)="load()">Coba lagi</button></section> }
      @else if (application(); as item) {
        <a class="back-link" [routerLink]="backUrl()" [queryParams]="backParams()">← Kembali ke pengajuan</a>
        <section class="page-heading"><div><p class="eyebrow">Platform / Pengajuan toko</p><h1>{{item.storeName}}</h1><p class="description"><span class="status-pill" [class.status-closed]="item.status==='CLOSED'" [class.status-done]="item.status==='PROVISIONED'">{{label(item.status)}}</span></p></div></section>
        @if(showProvisioning()){ <app-tenant-provisioning-form [application]="item" (completed)="provisioned($event)" (cancelled)="provisioningCancelled()" /> }
        @else {<div class="detail-layout"><section class="detail-card"><h2>Informasi pengajuan</h2><dl><div><dt>Nomor pengajuan</dt><dd>{{item.id}}</dd></div><div><dt>Nama toko</dt><dd>{{item.storeName}}</dd></div><div><dt>Nomor HP</dt><dd>{{item.phoneNumber}}</dd></div><div><dt>Usulan domain</dt><dd class="breakable">{{item.proposedDomain}}</dd></div>@if(item.tenantId){<div><dt>ID tenant</dt><dd>{{item.tenantId}}</dd></div>}</dl>@if(item.status==='IN_REVIEW'){<p class="hint">Hubungi calon pemilik melalui nomor HP untuk menyepakati alamat final. Pengajuan ini belum memberi akses toko.</p>}</section>
          @if(item.status==='IN_REVIEW'){<section class="detail-card detail-actions"><h2>Tindakan</h2>
            @if(editing()){<form (submit)="saveProposal($event)" novalidate><div class="field"><label for="edit-domain">Usulan domain</label><input #editDomain id="edit-domain" maxlength="253" autocapitalize="none" [value]="proposal()" (input)="proposal.set(read($event));editError.set('')" [attr.aria-invalid]="editError()?'true':null" aria-describedby="edit-hint edit-error"><p id="edit-hint" class="hint">Hostname saja, misalnya tokomawar.example.</p>@if(editError()){<p id="edit-error" class="field-error">{{editError()}}</p>}</div><div class="actions"><button class="primary-button" [disabled]="saving()">{{saving()?'Menyimpan…':'Simpan usulan'}}</button><button type="button" class="secondary-button" [disabled]="saving()" (click)="cancelEdit()">Batal</button></div></form>}
            @else {<button class="primary-button" (click)="openProvisioning()">Siapkan toko</button><button class="secondary-button block-button" (click)="startEdit()">Ubah usulan domain</button><button #closeTrigger class="danger-button block-button" (click)="openCloseDialog()">Tutup pengajuan</button>}
          </section>}</div>}
        @if(actionError()){<p class="error-panel" role="alert">{{actionError()}}</p>}
      }
      <dialog #closeDialog class="confirm-dialog" (close)="restoreCloseFocus()"><form method="dialog"><h2>Tutup pengajuan?</h2><p>Pengajuan <strong>{{application()?.storeName}}</strong> akan ditutup dan tidak bisa diproses menjadi toko.</p>@if(closeError()){<p class="field-error" role="alert">{{closeError()}}</p>}<div class="actions"><button class="secondary-button" (click)="dismissClose()">Batal</button><button type="button" class="danger-button" [disabled]="saving()" (click)="confirmClose()">{{saving()?'Menutup…':'Tutup pengajuan'}}</button></div></form></dialog>
    </pa-shell>
  `, styleUrl: './tenant-onboarding.css',
})
export class TenantApplicationDetailPage {
  protected readonly access = inject(PlatformAdminAccess); private readonly route = inject(ActivatedRoute); private readonly router = inject(Router);
  protected readonly application = signal<TenantApplication | null>(null); protected readonly busy = signal(true); protected readonly loadError = signal(''); protected readonly error = signal('');
  protected readonly editing = signal(false); protected readonly proposal = signal(''); protected readonly editError = signal(''); protected readonly actionError = signal(''); protected readonly saving = signal(false);
  protected readonly showProvisioning = signal(false); protected readonly credential = signal<ProvisioningResult | null>(null); protected readonly closeError = signal('');
  private readonly dialog = viewChild<ElementRef<HTMLDialogElement>>('closeDialog'); private readonly closeButton = viewChild<ElementRef<HTMLButtonElement>>('closeTrigger'); private restoreFocus = false;
  constructor() { void this.load(); }
  protected read(e: Event): string { return (e.target as HTMLInputElement).value; }
  protected label(status: ApplicationStatus): string { return statusLabel(status); }
  protected backUrl(): string { return '/pengajuan-toko'; }
  protected backParams(): Record<string,string> { return { page: String(this.route.snapshot.queryParamMap.get('page') ?? '0') }; }
  protected async load(): Promise<void> {
    const id = this.route.snapshot.paramMap.get('applicationId'); if (!id) { this.error.set('NOT_FOUND'); this.busy.set(false); return; }
    this.busy.set(true); this.loadError.set(''); this.error.set('');
    try { this.application.set((await this.access.request<TenantApplication>(`tenant-applications/${encodeURIComponent(id)}`)).data); }
    catch(e) { if (e instanceof AccessFailure && e.status === 404) this.error.set('NOT_FOUND'); else if (e instanceof AccessFailure && e.status === 403) { if (await this.refreshProvisionAccess()) this.loadError.set('Akses membaca pengajuan ditolak. Operasi tidak diulang.'); } else if (!(e instanceof AccessFailure && e.status === 401)) this.loadError.set('Tidak dapat menghubungi layanan. Coba lagi.'); }
    finally { this.busy.set(false); }
  }
  protected startEdit(): void { this.proposal.set(this.application()?.proposedDomain ?? ''); this.editError.set(''); this.editing.set(true); }
  protected cancelEdit(): void { this.editing.set(false); this.editError.set(''); this.proposal.set(this.application()?.proposedDomain ?? ''); document.querySelector<HTMLButtonElement>('.detail-actions > button:nth-of-type(2)')?.focus(); }
  protected async saveProposal(event: Event): Promise<void> { event.preventDefault(); const value=this.proposal().trim(); if(!validDomain(value)){this.editError.set('Masukkan hostname saja, misalnya tokomawar.example.'); document.getElementById('edit-domain')?.focus(); return;} this.saving.set(true);this.editError.set('');try{this.application.set((await this.access.request<TenantApplication>(`tenant-applications/${this.application()!.id}`,{method:'PATCH',body:{proposedDomain:value}})).data);this.editing.set(false);}catch(e){if(e instanceof AccessFailure&&e.status===403){if(await this.refreshProvisionAccess())this.editError.set('Akses perubahan ditolak. Izin terbaru telah diperiksa dan operasi tidak diulang.');}else{this.editError.set(messageFor(e,'menyimpan usulan domain'));if(e instanceof AccessFailure&&e.status===409){await this.load();this.editing.set(false);}}}finally{this.saving.set(false);} }
  protected openProvisioning(): void { this.actionError.set('');this.showProvisioning.set(true); }
  protected openCloseDialog(): void { this.restoreFocus=true;this.closeError.set('');this.dialog()?.nativeElement.showModal();this.dialog()?.nativeElement.querySelector<HTMLButtonElement>('button.secondary-button')?.focus(); }
  protected dismissClose(): void { this.dialog()?.nativeElement.close(); }
  protected restoreCloseFocus(): void { if(this.restoreFocus){this.restoreFocus=false;this.closeButton()?.nativeElement.focus();} }
  protected async confirmClose(): Promise<void> { const item=this.application();if(!item||this.saving())return;this.saving.set(true);this.closeError.set('');try{this.application.set((await this.access.request<TenantApplication>(`tenant-applications/${item.id}/close`,{method:'POST'})).data);this.dialog()?.nativeElement.close();this.restoreFocus=false;document.querySelector<HTMLElement>('.page-heading h1')?.focus();}catch(e){if(e instanceof AccessFailure&&e.status===403){if(await this.refreshProvisionAccess())this.closeError.set('Akses menutup pengajuan ditolak. Izin terbaru telah diperiksa dan operasi tidak diulang.');}else{this.closeError.set(messageFor(e,'menutup pengajuan'));if(e instanceof AccessFailure&&e.status===409)await this.load();}}finally{this.saving.set(false);} }
  protected async provisioningCancelled(): Promise<void> { this.showProvisioning.set(false);this.actionError.set('Status pengajuan sudah berubah. Detail dimuat ulang; tinjau status terbaru sebelum mencoba lagi.');await this.load(); }
  protected provisioned(result: ProvisioningResult): void { this.credential.set(result);this.showProvisioning.set(false);this.application.update(item=>item?{...item,status:'PROVISIONED',tenantId:result.tenantId}:item); }
  protected async finishProvisioning(): Promise<void> { this.credential.set(null);await this.load(); }
  private async refreshProvisionAccess(): Promise<boolean> { try{await this.access.refresh();if(!this.access.hasPermission('tenants.provision')){await this.router.navigateByUrl('/denied');return false;}return true;}catch(e){if(e instanceof AccessFailure&&e.status===401)await this.router.navigateByUrl('/login');else if(this.access.token())await this.router.navigateByUrl('/access-error');return false;} }
}

@Component({
  selector: 'app-tenant-provisioning-form', standalone: true,
  template: `
    <section class="provision-card"><div class="card-heading"><div><h2>{{application() ? 'Siapkan toko dari pengajuan' : 'Data toko dan pemilik'}}</h2><p>Pastikan URL login final sudah disepakati dan siap digunakan.</p></div></div>
      @if(application();as app){<dl class="compact-summary"><div><dt>Nama toko</dt><dd>{{app.storeName}}</dd></div><div><dt>Nomor HP</dt><dd>{{app.phoneNumber}}</dd></div><div><dt>Usulan domain</dt><dd>{{app.proposedDomain}}</dd></div></dl>}
      <form (submit)="provision($event)" novalidate>
        @if(direct()){<div class="form-grid"><div class="field"><label for="store-name">Nama toko</label><input #storeField id="store-name" maxlength="255" autocomplete="organization" [value]="storeName()" (input)="storeName.set(read($event));clear('storeName')" [attr.aria-invalid]="errors()['storeName']?'true':null" [attr.aria-describedby]="errors()['storeName']?'store-name-error':null">@if(errors()['storeName']){<p id="store-name-error" class="field-error">{{errors()['storeName']}}</p>}</div><div class="field"><label for="owner-phone">Nomor HP pemilik</label><input #phoneField id="owner-phone" type="tel" maxlength="32" autocomplete="tel" [value]="phoneNumber()" (input)="phoneNumber.set(read($event));clear('phoneNumber')" [attr.aria-invalid]="errors()['phoneNumber']?'true':null" [attr.aria-describedby]="errors()['phoneNumber']?'owner-phone-error':null">@if(errors()['phoneNumber']){<p id="owner-phone-error" class="field-error">{{errors()['phoneNumber']}}</p>}</div></div>}
        <div class="form-grid"><div class="field"><label for="owner-username">Username pemilik</label><input #usernameField id="owner-username" maxlength="128" autocomplete="off" [value]="ownerUsername()" (input)="ownerUsername.set(read($event));clear('ownerUsername')" [attr.aria-invalid]="errors()['ownerUsername']?'true':null" [attr.aria-describedby]="errors()['ownerUsername']?'owner-username-error':'username-hint'"><p id="username-hint" class="hint">Username hanya unik dalam toko ini.</p>@if(errors()['ownerUsername']){<p id="owner-username-error" class="field-error">{{errors()['ownerUsername']}}</p>}</div><div class="field"><label for="login-url">URL login final</label><input #urlField id="login-url" maxlength="2048" inputmode="url" autocapitalize="none" placeholder="https://tokomawar.example/" [value]="loginUrl()" (input)="loginUrl.set(read($event));ready.set(false);clear('loginUrl')" [attr.aria-invalid]="errors()['loginUrl']?'true':null" [attr.aria-describedby]="errors()['loginUrl']?'login-url-error':'url-hint'"><p id="url-hint" class="hint">Contoh domain toko: https://tokomawar.example/ atau host Dagantara: https://toko.dagantara/nama-toko</p>@if(errors()['loginUrl']){<p id="login-url-error" class="field-error">{{errors()['loginUrl']}}</p>}</div></div>
        <label class="ready-check"><input #readyField id="ready-field" type="checkbox" [checked]="ready()" (change)="ready.set(readyField.checked);clear('ready')"><span>Saya sudah menyepakati URL ini dengan pemilik dan memastikan URL siap digunakan</span></label>@if(errors()['ready']){<p class="field-error" id="ready-error">{{errors()['ready']}}</p>}
        <aside class="impact-note"><strong>Yang akan dibuat</strong><span>Satu toko aktif dan satu akun Pemilik Tenant dengan role TENANT_ADMIN serta password sementara.</span></aside>
        @if(error()){<p class="error-panel" role="alert">{{error()}}</p>}
        <div class="actions"><button class="primary-button" [disabled]="busy()">{{busy()?(application()?'Menyiapkan toko…':'Menyimpan…'):'Buat toko dan akun pemilik'}}</button><button type="button" class="secondary-button" [disabled]="busy()" (click)="cancelled.emit()">Batal</button></div>
      </form>
    </section>
  `, styleUrl: './tenant-onboarding.css',
})
export class TenantProvisioningForm {
  readonly application = input<TenantApplication | null>(null); readonly direct = input(false); readonly completed = output<ProvisioningResult>(); readonly cancelled = output<void>();
  protected readonly storeName=signal('');protected readonly phoneNumber=signal('');protected readonly ownerUsername=signal('');protected readonly loginUrl=signal('');protected readonly ready=signal(false);
  protected readonly errors=signal<Record<string,string>>({});protected readonly error=signal('');protected readonly busy=signal(false);private readonly access=inject(PlatformAdminAccess);private readonly router=inject(Router);
  protected read(e:Event):string{return(e.target as HTMLInputElement).value;} protected clear(field:string):void{this.errors.update(old=>{const next={...old};delete next[field];return next;});this.error.set('');}
  constructor(){ effect(()=>{ const app=this.application(); if(app && this.loginUrl()==='') this.loginUrl.set(`https://${app.proposedDomain}/`); }); }
  private validLoginUrl(value:string):boolean {
    if(value.length>2048)return false;
    try { const url=new URL(value); if(!['http:','https:'].includes(url.protocol)||url.username||url.password||url.port||url.search||url.hash)return false;
      const platformHost=location.hostname.toLowerCase();
      if(url.hostname.toLowerCase()===platformHost) return /^\/[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(url.pathname);
      return url.pathname==='/'||url.pathname==='';
    } catch{return false;}
  }
  protected async provision(event:Event):Promise<void>{event.preventDefault();if(this.busy())return;const app=this.application();const errors:Record<string,string>={};if(this.direct()){if(!this.storeName().trim())errors['storeName']='Masukkan nama toko.';else if(this.storeName().trim().length>255)errors['storeName']='Nama toko maksimal 255 karakter.';if(!this.phoneNumber().trim())errors['phoneNumber']='Masukkan nomor HP.';else if(this.phoneNumber().trim().length>32)errors['phoneNumber']='Nomor HP maksimal 32 karakter.';}if(!this.ownerUsername().trim())errors['ownerUsername']='Masukkan username pemilik.';else if(this.ownerUsername().trim().length>128)errors['ownerUsername']='Username maksimal 128 karakter.';if(!this.validLoginUrl(this.loginUrl().trim()))errors['loginUrl']='Masukkan URL http atau https tanpa port, query, atau fragmen. URL domain memakai root; URL Dagantara memakai satu slug.';if(!this.ready())errors['ready']='Pastikan URL telah disepakati dan siap digunakan.';this.errors.set(errors);this.error.set('');const first=Object.keys(errors)[0];if(first){document.getElementById(({storeName:'store-name',phoneNumber:'owner-phone',ownerUsername:'owner-username',loginUrl:'login-url',ready:'ready-field'} as Record<string,string>)[first]??'owner-username')?.focus();return;}
    this.busy.set(true);try{const body={...(app?{}:{storeName:this.storeName().trim(),phoneNumber:this.phoneNumber().trim()}),ownerUsername:this.ownerUsername().trim(),loginUrl:this.loginUrl().trim(),loginUrlReady:true};const endpoint=app?`tenant-applications/${app.id}/provision`:'tenants';const result=await this.access.request<ProvisioningResult>(endpoint,{method:'POST',body});this.completed.emit(result.data);}catch(e){this.error.set(messageFor(e,'menyiapkan toko'));if(e instanceof AccessFailure&&e.status===409&&e.code==='APPLICATION_NOT_IN_REVIEW')this.cancelled.emit();if(e instanceof AccessFailure&&e.status===409&&e.code==='LOGIN_URL_IN_USE'){this.ready.set(false);this.errors.set({loginUrl:'URL ini sudah digunakan. Sepakati alamat lain dan tandai kembali konfirmasi kesiapan.'});document.getElementById('login-url')?.focus();}if(e instanceof AccessFailure&&e.status===403){try{await this.access.refresh();if(!this.access.hasPermission('tenants.provision'))await this.router.navigateByUrl('/denied');}catch(refreshError){if(refreshError instanceof AccessFailure&&refreshError.status===401)await this.router.navigateByUrl('/login');else if(this.access.token())await this.router.navigateByUrl('/access-error');}}}finally{this.busy.set(false);}
  }
}

@Component({
  selector: 'app-provisioning-result', standalone: true,
  template: `<section class="result-card" aria-labelledby="provisioned-title"><p class="eyebrow">PROVISIONING BERHASIL</p><h1 id="provisioned-title" #title tabindex="-1">Toko berhasil dibuat</h1><p class="description">Serahkan URL dan kredensial ini langsung kepada pemilik melalui kontak yang telah disepakati. Password sementara hanya tersedia selama panel ini terbuka.</p><div class="credential-list"><div class="credential-item"><label for="result-url">URL login final</label><div class="credential-control"><input id="result-url" readonly [value]="credential().loginUrl"><button class="quiet-button" (click)="copy('URL login final',credential().loginUrl)">Salin URL</button></div><p class="hint">Titik masuk Admin Tenant: {{adminUrl()}}</p></div><div class="credential-item"><label for="result-username">Username pemilik</label><div class="credential-control"><input id="result-username" readonly [value]="credential().ownerUsername"><button class="quiet-button" (click)="copy('username',credential().ownerUsername)">Salin username</button></div></div><div class="credential-item"><label for="result-password">Password sementara</label><div class="credential-control"><input id="result-password" [type]="visible()?'text':'password'" readonly [value]="credential().temporaryPassword"><button class="quiet-button" (click)="visible.update(v=>!v)">{{visible()?'Sembunyikan':'Tampilkan'}}</button><button class="quiet-button" (click)="copy('password sementara',credential().temporaryPassword)">Salin password sementara</button></div></div></div><p class="result-meta">ID tenant: <strong>{{credential().tenantId}}</strong></p><p class="sr-only" role="status" aria-live="polite">{{announcement()}}</p><div class="actions"><button class="primary-button" (click)="finished.emit()">Selesai dan bersihkan kredensial</button></div></section>`, styleUrl: './tenant-onboarding.css',
})
export class ProvisioningResultPanel {
  readonly credential=input.required<ProvisioningResult>();readonly finished=output<void>();protected readonly visible=signal(false);protected readonly announcement=signal('');private readonly title=viewChild<ElementRef<HTMLElement>>('title');
  constructor(){effect(()=>{this.credential();window.setTimeout(()=>this.title()?.nativeElement.focus(),0);});}
  protected adminUrl():string{const base=this.credential().loginUrl.replace(/\/$/,'');return new URL(base).pathname==='/'?`${base}/admin`:`${base}/admin`;}
  protected async copy(label:string,value:string):Promise<void>{try{await navigator.clipboard.writeText(value);this.announcement.set(`${label} disalin.`);}catch{this.announcement.set(`Clipboard tidak tersedia. Pilih teks pada field ${label} lalu salin dengan keyboard.`);}}
}
