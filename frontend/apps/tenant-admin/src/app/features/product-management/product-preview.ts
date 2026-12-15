import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { filter } from 'rxjs';
import { NavigationEnd } from '@angular/router';
import { AccessRequestFailure, TenantAdminAccess } from '../../core/tenant-admin-access';

interface Category { id: string; name: string; }
interface Value { id: string; label: string; code?: string; }
interface Option { id: string; name: string; values: Value[]; }
interface Variant { id: string; optionValueIds: string[]; sku: string; skuMode: 'AUTO' | 'MANUAL'; }
interface Media { id: string; url: string; optionValueIds: string[]; }
interface Product { id: string; name: string; description: string | null; priceIdr: number | null; productCode: string; status: 'DRAFT' | 'PUBLISHED'; categoryIds: string[]; primaryCategoryId: string; options: Option[]; variants: Variant[]; media: Media[]; }
interface Summary { id: string; name: string; priceIdr: number | null; status: Product['status']; primaryCategoryId: string; }
interface OptionDraft { name: string; values: string; codes: string; }
type SkuMode = 'AUTO' | 'MANUAL';
export interface PreviewProduct { readonly name: string; }

@Component({
  imports: [RouterLink],
  templateUrl: './product-preview.html',
  styleUrl: './product-preview.css',
})
export class ProductPreview {
  protected readonly access = inject(TenantAdminAccess);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  protected readonly products = signal<Summary[]>([]);
  protected readonly skuByProduct = signal<Record<string, string>>({});
  protected readonly categories = signal<Category[]>([]);
  protected readonly product = signal<Product | null>(null);
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly error = signal('');
  protected readonly notice = signal('');
  protected readonly search = signal('');
  protected readonly query = signal('');
  protected readonly creating = signal(false);
  protected readonly categoryView = signal(false);
  protected readonly name = signal('');
  protected readonly description = signal('');
  protected readonly price = signal('');
  protected readonly code = signal('');
  protected readonly categoryIds = signal<string[]>([]);
  protected readonly primaryId = signal('');
  protected readonly categorySelection = signal<string[]>([]);
  protected readonly selectedPrimary = signal('');
  protected readonly newCategory = signal('');
  protected readonly optionName = signal('');
  protected readonly optionValues = signal('');
  protected readonly optionDrafts = signal<OptionDraft[]>([{ name: '', values: '', codes: '' }]);
  protected readonly variantIds = signal<string[]>([]);
  protected readonly skuMode = signal<SkuMode>('AUTO');
  protected readonly sku = signal('');
  protected readonly mediaUrl = signal('');
  protected readonly linkMedia = signal('');
  protected readonly linkValues = signal<string[]>([]);
  protected readonly page = signal(0);
  protected readonly totalPages = signal(0);
  protected readonly editingSkuId = signal('');
  protected readonly editingSku = signal('');
  protected readonly editingSkuMode = signal<SkuMode>('MANUAL');
  protected readonly newValueOptionId = signal('');
  protected readonly newValueLabel = signal('');
  protected readonly newValueCode = signal('');
  protected readonly editingValueId = signal('');
  protected readonly editingValueLabel = signal('');
  protected readonly editingValueCode = signal('');
  protected readonly currency = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 });
  protected readonly filteredProducts = computed(() => {
    const query = this.search().trim().toLocaleLowerCase();
    return this.products().filter((p) => `${p.name} ${this.skuByProduct()[p.id] ?? ''}`.toLocaleLowerCase().includes(query));
  });
  protected readonly canRead = computed(() => this.access.hasPermission('catalog.read'));
  protected readonly canManage = computed(() => this.access.hasPermission('catalog.manage'));
  protected get hasOptionDrafts(): boolean { return this.optionDrafts().some((item) => item.name.trim() || item.values.trim()); }
  protected readonly isList = computed(() => !this.idFromRoute() && !this.creating());
  private currentId = '';
  private viewKind: 'products' | 'categories' = 'products';

  constructor() {
    this.router.events.pipe(filter((event) => event instanceof NavigationEnd), takeUntilDestroyed()).subscribe(() => void this.syncRoute());
    effect(() => { const state = this.access.permissionState(); if (state === 'ready') void this.syncRoute(); });
    queueMicrotask(() => void this.syncRoute());
  }

  protected input(event: Event): string { return (event.target as HTMLInputElement).value; }
  protected setSkuMode(event: Event): void { this.skuMode.set((event.target as HTMLSelectElement).value as SkuMode); }
  protected setSkuEditMode(event: Event): void { this.editingSkuMode.set((event.target as HTMLSelectElement).value as SkuMode); }
  protected updateOptionDraft(index: number, key: keyof OptionDraft, event: Event): void { this.optionDrafts.update((items) => items.map((item, i) => i === index ? { ...item, [key]: this.input(event) } : item)); }
  protected addOptionDraft(): void { this.optionDrafts.update((items) => [...items, { name: '', values: '', codes: '' }]); }
  protected idFromRoute(): string { const parts = this.router.url.split('?')[0].split('/').filter(Boolean); const idx = parts.lastIndexOf('produk'); return idx >= 0 ? parts[idx + 1] ?? '' : ''; }
  protected get base(): string { const parts = location.pathname.split('/').filter(Boolean); const prefix = parts[0] && parts[0] !== 'admin' ? `/${parts[0]}` : ''; return `${prefix}/admin/katalog`; }
  protected categoryName(id: string): string { return this.categories().find((c) => c.id === id)?.name ?? 'Kategori'; }
  protected skuLabel(id: string): string { return this.skuByProduct()[id] ?? '—'; }
  protected optionLabel(ids: string[]): string { const values = this.product()?.options.flatMap((o) => o.values).filter((v) => ids.includes(v.id)).map((v) => v.label) ?? []; return values.length ? values.join(' / ') : 'Varian bawaan'; }
  protected get previewSku(): string { const product = this.product(); return product ? [product.productCode, ...product.options.map((o) => o.values.find((v) => this.variantIds().includes(v.id))?.code)].filter(Boolean).join('-').trim().toUpperCase() : ''; }

  private async syncRoute(): Promise<void> {
    if (this.access.permissionState() !== 'ready') return;
    const parts = this.router.url.split('?')[0].split('/').filter(Boolean);
    this.viewKind = parts.includes('kategori') ? 'categories' : 'products';
    this.categoryView.set(this.viewKind === 'categories');
    if (this.viewKind === 'categories') { if (this.canRead()) await this.loadCategories(); return; }
    const id = this.idFromRoute();
    if (!id) { this.creating.set(false); this.product.set(null); if (this.canRead()) await Promise.all([this.loadProducts(), this.loadCategories()]); return; }
    if (id === 'tambah') { this.creating.set(true); this.product.set(null); await this.loadCategories(); return; }
    this.creating.set(false); if (id !== this.currentId) { this.currentId = id; await this.loadProduct(id); }
  }

  protected async loadProducts(page = this.page()): Promise<void> { this.loading.set(true); this.error.set(''); try { const r = await this.access.request<Summary[]>(`catalog/products?page=${page}&size=20`); this.products.set(r.data); this.page.set(r.meta?.page ?? page); this.totalPages.set(r.meta?.totalPages ?? 1); const details = await Promise.allSettled(r.data.map((item) => this.access.request<Product>(`catalog/products/${encodeURIComponent(item.id)}`))); const skuIndex: Record<string, string> = {}; details.forEach((result, index) => { if (result.status === 'fulfilled') skuIndex[r.data[index].id] = result.value.data.variants[0]?.sku ?? ''; }); this.skuByProduct.set(skuIndex); } catch (e) { this.fail(e, 'Daftar produk gagal dimuat.'); } finally { this.loading.set(false); } }
  protected async loadProductForRetry(): Promise<void> { const id = this.idFromRoute(); if (id && id !== 'tambah') await this.loadProduct(id); else if (this.categoryView()) await this.loadCategories(); else await this.loadProducts(); }
  protected toggleVariantChoice(optionId: string, valueId: string): void { const p = this.product(); if (!p) return; const option = p.options.find((item) => item.id === optionId); const valueIds = new Set(option?.values.map((value) => value.id) ?? []); this.variantIds.set([...this.variantIds().filter((id) => !valueIds.has(id)), ...(valueId ? [valueId] : [])]); }
  protected async loadCategories(): Promise<void> { try { const r = await this.access.request<Category[]>('catalog/categories?page=0&size=100'); this.categories.set(r.data); } catch (e) { this.fail(e, 'Kategori gagal dimuat.'); } }
  private async loadProduct(id: string): Promise<void> { this.loading.set(true); this.error.set(''); this.product.set(null); try { const [detail] = await Promise.all([this.access.request<Product>(`catalog/products/${encodeURIComponent(id)}`), this.loadCategories()]); const p = detail.data; this.product.set(p); this.categorySelection.set([...p.categoryIds]); this.selectedPrimary.set(p.primaryCategoryId); } catch (e) { this.fail(e, 'Produk tidak ditemukan atau tidak tersedia untuk tenant ini.'); } finally { this.loading.set(false); } }
  private fail(error: unknown, fallback: string): void { const status = (error as { status?: number })?.status; const detail = error instanceof AccessRequestFailure ? error.detail : ''; this.error.set(status === 401 ? 'Sesi berakhir. Masuk kembali untuk melanjutkan.' : status === 403 ? 'Akun ini tidak memiliki izin katalog yang diperlukan.' : status === 404 ? 'Data tidak ditemukan.' : (status === 409 || status === 400) && detail ? detail : status === 409 ? 'Perubahan bertentangan dengan keadaan produk. Periksa isian lalu coba lagi.' : status === 400 ? 'Isian tidak valid. Periksa kembali tanpa kehilangan perubahan.' : fallback); }

  protected async createCategory(): Promise<void> { const name = this.newCategory().trim(); if (!name || !this.canManage()) return; this.saving.set(true); this.error.set(''); try { const result = await this.access.request<Category>('catalog/categories', { method: 'POST', body: { name } }); this.categories.set([...this.categories(), result.data]); this.newCategory.set(''); this.notice.set('Kategori tersimpan.'); } catch (e) { this.fail(e, 'Kategori tidak dapat disimpan.'); } finally { this.saving.set(false); } }
  protected toggleCategory(id: string): void { const next = this.categoryIds().includes(id) ? this.categoryIds().filter((x) => x !== id) : [...this.categoryIds(), id]; this.categoryIds.set(next); if (!next.includes(this.primaryId())) this.primaryId.set(''); if (!this.primaryId() && next.length === 1) this.primaryId.set(next[0]); }
  protected toggleSavedCategory(id: string): void { const next = this.categorySelection().includes(id) ? this.categorySelection().filter((x) => x !== id) : [...this.categorySelection(), id]; this.categorySelection.set(next); if (!next.includes(this.selectedPrimary())) this.selectedPrimary.set(''); if (!this.selectedPrimary() && next.length === 1) this.selectedPrimary.set(next[0]); }
  protected async saveCategories(): Promise<void> { const p = this.product(); if (!p || !this.canManage()) return; if (!this.categorySelection().length || !this.selectedPrimary()) { this.error.set('Pilih minimal satu kategori dan satu Kategori utama.'); return; } this.saving.set(true); this.error.set(''); try { const result = await this.access.request<{ categoryIds: string[]; primaryCategoryId: string }>(`catalog/products/${p.id}/categories`, { method: 'PUT', body: { categoryIds: this.categorySelection(), primaryCategoryId: this.selectedPrimary() } }); this.product.set({ ...p, ...result.data }); this.notice.set('Kategori produk diperbarui.'); } catch (e) { this.fail(e, 'Kategori tidak berubah.'); } finally { this.saving.set(false); } }
  protected async createProduct(event: Event): Promise<void> { event.preventDefault(); if (!this.canManage()) return; if (!this.categoryIds().length || !this.primaryId()) { this.error.set('Pilih kategori dan tetapkan satu Kategori utama.'); return; } const drafts = this.optionDrafts().filter((item) => item.name.trim() || item.values.trim()); const opts = drafts.map((item) => { const labels = item.values.split(',').map((label) => label.trim()).filter(Boolean); const codes = item.codes.split(',').map((code) => code.trim()); return { name: item.name.trim(), values: labels.map((label, index) => ({ label, ...(codes[index] ? { code: codes[index] } : {}) })) }; }); if (opts.some((o) => !o.name || !o.values.length)) { this.error.set('Setiap opsi harus memiliki nama dan minimal satu nilai.'); return; } this.saving.set(true); this.error.set(''); try { const result = await this.access.request<Product>('catalog/products', { method: 'POST', body: { name: this.name().trim(), description: this.description().trim() || null, priceIdr: this.price().trim() === '' ? null : Number(this.price()), categoryIds: this.categoryIds(), primaryCategoryId: this.primaryId(), productCode: this.code().trim() || null, options: opts, ...(opts.length ? {} : { skuMode: this.skuMode(), ...(this.skuMode() === 'MANUAL' ? { sku: this.sku().trim() } : {}) }) } }); this.notice.set('Draft produk tersimpan.'); this.currentId = result.data.id; await this.router.navigateByUrl(`${this.base}/produk/${result.data.id}`); } catch (e) { this.fail(e, 'Draft tidak dapat disimpan.'); } finally { this.saving.set(false); } }
  protected async saveDetails(): Promise<void> { const p = this.product(); if (!p || !this.canManage()) return; this.saving.set(true); this.error.set(''); try { const result = await this.access.request<Product>(`catalog/products/${p.id}/details`, { method: 'PUT', body: { name: p.name, description: p.description, priceIdr: p.priceIdr, productCode: p.productCode } }); this.product.set({ ...p, ...result.data }); this.notice.set('Detail produk diperbarui.'); } catch (e) { this.fail(e, 'Detail tidak dapat diperbarui.'); } finally { this.saving.set(false); } }
  protected async publish(status: 'DRAFT' | 'PUBLISHED'): Promise<void> { const p = this.product(); if (!p || !this.canManage()) return; const label = status === 'PUBLISHED' ? 'menerbitkan' : 'menarik produk ke Draft'; if (!window.confirm(`Konfirmasi ${label} “${p.name}”?`)) return; this.saving.set(true); this.error.set(''); try { await this.access.request(`catalog/products/${p.id}/publication`, { method: 'PUT', body: { status } }); this.product.set({ ...p, status }); this.notice.set(status === 'PUBLISHED' ? 'Produk berhasil diterbitkan.' : 'Produk ditarik ke Draft.'); } catch (e) { this.fail(e, 'Status publikasi tidak dapat diubah.'); } finally { this.saving.set(false); } }
  protected async addVariant(): Promise<void> { const p = this.product(); if (!p || !this.variantIds().length || !this.canManage()) return; this.saving.set(true); this.error.set(''); try { const v = await this.access.request<Variant>(`catalog/products/${p.id}/variants`, { method: 'POST', body: { optionValueIds: this.variantIds(), skuMode: this.skuMode(), ...(this.skuMode() === 'MANUAL' ? { sku: this.sku().trim() } : {}) } }); this.product.set({ ...p, variants: [...p.variants, v.data] }); this.variantIds.set([]); this.sku.set(''); this.notice.set(`Varian ${v.data.sku} tersimpan.`); } catch (e) { this.fail(e, 'Varian tidak dapat disimpan. Konflik SKU atau kombinasi ditolak server.'); } finally { this.saving.set(false); } }
  protected async addMedia(): Promise<void> { const p = this.product(); const url = this.mediaUrl().trim(); if (!p || !url || !this.canManage()) return; this.saving.set(true); this.error.set(''); try { const result = await this.access.request<Media>(`catalog/products/${p.id}/media`, { method: 'POST', body: { url } }); this.product.set({ ...p, media: [...p.media, result.data] }); this.mediaUrl.set(''); this.notice.set('Media tersimpan.'); } catch (e) { this.fail(e, 'URL media tidak dapat disimpan. Gunakan URL HTTP atau HTTPS.'); } finally { this.saving.set(false); } }
  protected async saveMediaLinks(): Promise<void> { const p = this.product(); const mediaId = this.linkMedia(); if (!p || !mediaId || !this.canManage()) return; this.saving.set(true); this.error.set(''); try { const result = await this.access.request<Media>(`catalog/products/${p.id}/media/${mediaId}/option-values`, { method: 'PUT', body: { optionValueIds: this.linkValues() } }); this.product.set({ ...p, media: p.media.map((m) => m.id === mediaId ? result.data : m) }); this.notice.set('Tautan nilai opsi diperbarui.'); } catch (e) { this.fail(e, 'Tautan media tidak berubah.'); } finally { this.saving.set(false); } }
  protected selectMedia(m: Media): void { this.linkMedia.set(m.id); this.linkValues.set([...m.optionValueIds]); }
  protected beginSkuEdit(variant: Variant): void { this.editingSkuId.set(variant.id); this.editingSku.set(variant.sku); this.editingSkuMode.set(variant.skuMode); }
  protected async saveSku(variant: Variant): Promise<void> { const p = this.product(); if (!p || !this.canManage()) return; this.saving.set(true); this.error.set(''); try { const result = await this.access.request<Variant>(`catalog/products/${p.id}/variants/${variant.id}/sku`, { method: 'PUT', body: { skuMode: this.editingSkuMode(), ...(this.editingSkuMode() === 'MANUAL' ? { sku: this.editingSku().trim() } : {}) } }); this.product.set({ ...p, variants: p.variants.map((item) => item.id === variant.id ? result.data : item) }); this.editingSkuId.set(''); this.notice.set('SKU diperbarui pada varian yang sama.'); } catch (e) { const status = (e as { status?: number })?.status; this.error.set(status === 409 ? 'SKU tidak berubah: kemungkinan SKU sudah digunakan atau terkunci setelah penerimaan pertama.' : 'SKU tidak dapat diperbarui.'); } finally { this.saving.set(false); } }
  protected async addOptionValue(option: Option): Promise<void> { const p = this.product(); if (!p || !this.newValueLabel().trim() || !this.canManage()) return; this.saving.set(true); this.error.set(''); try { const result = await this.access.request<Value>(`catalog/products/${p.id}/options/${option.id}/values`, { method: 'POST', body: { label: this.newValueLabel().trim(), code: this.newValueCode().trim() || null } }); this.product.set({ ...p, options: p.options.map((item) => item.id === option.id ? { ...item, values: [...item.values, result.data] } : item) }); this.newValueLabel.set(''); this.newValueCode.set(''); this.newValueOptionId.set(''); this.notice.set('Nilai opsi ditambahkan.'); } catch (e) { this.fail(e, 'Nilai opsi tidak dapat ditambahkan.'); } finally { this.saving.set(false); } }
  protected beginValueEdit(value: Value): void { this.editingValueId.set(value.id); this.editingValueLabel.set(value.label); this.editingValueCode.set(value.code ?? ''); }
  protected async saveOptionValue(option: Option, value: Value): Promise<void> { const p = this.product(); if (!p || !this.editingValueLabel().trim() || !this.canManage()) return; this.saving.set(true); this.error.set(''); try { const result = await this.access.request<Value>(`catalog/products/${p.id}/options/${option.id}/values/${value.id}/details`, { method: 'PUT', body: { label: this.editingValueLabel().trim(), code: this.editingValueCode().trim() || null } }); this.product.set({ ...p, options: p.options.map((item) => item.id === option.id ? { ...item, values: item.values.map((candidate) => candidate.id === value.id ? result.data : candidate) } : item) }); this.editingValueId.set(''); this.notice.set('Nilai opsi diperbarui tanpa mengganti identitasnya.'); } catch (e) { this.fail(e, 'Nilai opsi tidak dapat diperbarui.'); } finally { this.saving.set(false); } }
  protected toggleValue(id: string, target: 'variant' | 'media'): void { const source = target === 'variant' ? this.variantIds() : this.linkValues(); const next = source.includes(id) ? source.filter((x) => x !== id) : [...source, id]; target === 'variant' ? this.variantIds.set(next) : this.linkValues.set(next); }
}
