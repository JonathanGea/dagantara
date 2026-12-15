import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AccessRequestFailure, TenantAdminAccess } from '../../core/tenant-admin-access';

interface ProductSummary { id: string; name: string; status: 'DRAFT' | 'PUBLISHED'; }
interface CatalogOption { id: string; name: string; values: { id: string; label: string }[]; }
interface CatalogVariant { id: string; optionValueIds: string[]; sku: string; }
interface CatalogProduct extends ProductSummary { options: CatalogOption[]; variants: CatalogVariant[]; }
interface ReceiptLine { id: string; variantId: string; sku: string; quantity: number; }
interface Receipt { id: string; warehouseId: string; receivedBy: string; createdAt: string; lines: ReceiptLine[]; }
interface DetailLine { id: string; variantId: string; sku: string; originalQuantity: number; effectiveQuantity: number; }
interface CorrectionLine { receiptLineId: string; previousQuantity: number; quantity: number; delta: number; }
interface Correction { id: string; receiptId: string; correctedBy: string; createdAt: string; reason: string; lines: CorrectionLine[]; }
interface ReceiptDetail { id: string; warehouseId: string; receivedBy: string; createdAt: string; lines: DetailLine[]; corrections: Correction[]; }
interface ReceiptSummary { id: string; warehouseId: string; receivedBy: string; createdAt: string; }
interface StockVariant { variantId: string; sku: string; optionValues: { optionId: string; optionName: string; valueId: string; label: string }[]; quantity: number; }
interface OptionTotal { optionId: string; optionName: string; values: { valueId: string; label: string; totalQuantity: number }[]; }
interface ProductStock { productId: string; variants: StockVariant[]; totalQuantity: number; optionTotals: OptionTotal[]; }
interface ReceiptEvent { kind: 'Penerimaan' | 'Koreksi'; id: string; receiptId: string; createdAt: string; by: string; summary: string; reason?: string; }
interface DraftLine { key: number; variant?: CatalogVariant; product?: CatalogProduct; quantity: string; query: string; open: boolean; active: number; error: string; }

@Component({
  imports: [RouterLink],
  templateUrl: './inventory-page.html',
  styleUrl: './inventory-page.css',
})
export class InventoryPage {
  protected readonly access = inject(TenantAdminAccess);
  private readonly router = inject(Router);
  protected readonly mode = signal<'receive' | 'stock' | 'history'>('stock');
  protected readonly products = signal<CatalogProduct[]>([]);
  protected readonly productsLoading = signal(false);
  protected readonly pageLoading = signal(false);
  protected readonly saving = signal(false);
  protected readonly error = signal('');
  protected readonly notice = signal('');
  protected readonly search = signal('');
  protected readonly selectedProductId = signal('');
  protected readonly stock = signal<ProductStock | null>(null);
  protected readonly draft = signal<DraftLine[]>([{ key: 1, quantity: '', query: '', open: false, active: 0, error: '' }]);
  protected readonly history = signal<ReceiptEvent[]>([]);
  protected readonly historyPage = signal(0);
  protected readonly totalPages = signal(1);
  protected readonly detail = signal<ReceiptDetail | null>(null);
  protected readonly correcting = signal(false);
  protected readonly correctionPending = signal(false);
  protected readonly reason = signal('');
  protected readonly correctionValues = signal<Record<string, string>>({});
  protected readonly searchResults = computed(() => {
    const query = this.search().trim().toLocaleLowerCase();
    return this.products().filter((product) => !query || `${product.name} ${product.variants.map((v) => v.sku).join(' ')}`.toLocaleLowerCase().includes(query));
  });
  protected readonly totalUnits = computed(() => this.draft().reduce((total, line) => total + (Number(line.quantity) || 0), 0));
  protected readonly uniqueLineCount = computed(() => this.draft().filter((line) => line.variant).length);
  protected readonly suggestions = (line: DraftLine) => {
    const q = line.query.trim().toLocaleLowerCase();
    if (!q) return [];
    return this.products().flatMap((product) => product.variants
      .filter((variant) => `${product.name} ${variant.sku} ${this.variantLabel(product, variant)}`.toLocaleLowerCase().includes(q))
      .map((variant) => ({ product, variant })));
  };
  protected readonly canRead = computed(() => this.access.hasPermission('inventory.read'));
  protected readonly canReceive = computed(() => this.access.hasPermission('inventory.receive'));
  protected readonly canCorrect = computed(() => this.access.hasPermission('inventory.correct'));
  protected readonly pageTitle = computed(() => this.mode() === 'receive' ? 'Terima Barang' : this.mode() === 'history' ? 'Riwayat Stok' : 'Saldo Stok');
  private keyCounter = 1;
  private receiptIdFromRoute = '';
  private pendingRequest?: { key: string; body: unknown };
  private pendingCorrection?: { key: string; receiptId: string; body: { reason: string; lines: { receiptLineId: string; quantity: number }[] } };
  private catalogLoaded = false;
  private queryPage = '';

  constructor() {
    this.syncRoute();
    this.router.events.pipe(takeUntilDestroyed()).subscribe(() => this.syncRoute());
    effect(() => {
      const permissionState = this.access.permissionState();
      if (permissionState === 'ready') untracked(() => void this.loadForRoute());
    });
  }

  protected input(event: Event): string { return (event.target as HTMLInputElement).value; }
  protected formatDate(value: string): string { return new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value)); }
  protected statusLabel(status: string): string { return status === 'DRAFT' ? 'Draft' : 'Terbit'; }
  protected variantLabel(product: CatalogProduct, variant: CatalogVariant): string {
    const values = product.options.flatMap((option) => option.values.filter((value) => variant.optionValueIds.includes(value.id)).map((value) => value.label));
    return values.length ? values.join(' / ') : 'Varian bawaan';
  }
  protected variantForLine(line: DetailLine): string {
    const product = this.products().find((item) => item.variants.some((variant) => variant.id === line.variantId));
    const variant = product?.variants.find((item) => item.id === line.variantId);
    return product && variant ? `${product.name} · ${this.variantLabel(product, variant)}` : line.sku;
  }
  protected productName(id: string): string { return this.products().find((product) => product.id === id)?.name ?? 'Produk'; }
  protected stockVariantLabel(variant: StockVariant): string { return variant.optionValues.length ? variant.optionValues.map((value) => value.label).join(' / ') : 'Varian bawaan'; }
  protected receiptSku(receipt: ReceiptDetail, lineId: string): string { return receipt.lines.find((line) => line.id === lineId)?.sku ?? 'SKU'; }
  protected setActiveSuggestion(key: number, active: number): void { this.patchLine(key, { active }); }
  protected selectProduct(id: string): void { this.selectedProductId.set(id); void this.loadStock(id); }
  protected addLine(): void { this.keyCounter++; this.draft.update((lines) => [...lines, { key: this.keyCounter, quantity: '', query: '', open: false, active: 0, error: '' }]); queueMicrotask(() => document.querySelector<HTMLInputElement>(`[data-picker="${this.keyCounter}"]`)?.focus()); }
  protected removeLine(key: number): void { this.draft.update((lines) => lines.filter((line) => line.key !== key)); if (!this.draft().length) this.addLine(); }
  protected updateQuery(key: number, event: Event): void { const query = this.input(event); this.patchLine(key, { query, open: !!query.trim(), active: 0, variant: undefined, product: undefined, error: '' }); }
  protected updateQuantity(key: number, event: Event): void { this.patchLine(key, { quantity: this.input(event), error: '' }); }
  protected chooseSuggestion(key: number, index?: number): void {
    const line = this.draft().find((item) => item.key === key); if (!line) return;
    const result = this.suggestions(line)[index ?? line.active]; if (!result) return;
    const existing = this.draft().find((item) => item.variant?.id === result.variant.id && item.key !== key);
    if (existing) {
      const combined = (Number(existing.quantity) || 0) + (Number(line.quantity) || 0);
      this.draft.update((rows) => rows.filter((row) => row.key !== key).map((row) => row.key === existing.key ? { ...row, quantity: String(combined), query: `${result.product.name} · ${this.variantLabel(result.product, result.variant)} · ${result.variant.sku}`, open: false } : row));
      this.notice.set(`SKU ${result.variant.sku} digabungkan. Jumlah gabungan ${combined} unit.`);
    } else {
      this.patchLine(key, { variant: result.variant, product: result.product, query: `${result.product.name} · ${this.variantLabel(result.product, result.variant)} · ${result.variant.sku}`, open: false, error: '' });
    }
    queueMicrotask(() => document.querySelector<HTMLInputElement>(`[data-quantity="${key}"]`)?.focus());
  }
  protected pickerKey(key: number, event: KeyboardEvent): void {
    const line = this.draft().find((item) => item.key === key); if (!line) return;
    const count = this.suggestions(line).length;
    if (event.key === 'ArrowDown' && count) { event.preventDefault(); this.patchLine(key, { open: true, active: (line.active + 1) % count }); }
    else if (event.key === 'ArrowUp' && count) { event.preventDefault(); this.patchLine(key, { open: true, active: (line.active - 1 + count) % count }); }
    else if (event.key === 'Enter' && line.open && count) { event.preventDefault(); this.chooseSuggestion(key); }
    else if (event.key === 'Escape') { event.preventDefault(); this.patchLine(key, { open: false }); }
  }
  protected changeCorrection(lineId: string, event: Event): void { this.correctionValues.update((values) => ({ ...values, [lineId]: this.input(event) })); }
  protected correctionDelta(line: DetailLine): number { const value = this.correctionValues()[line.id]; return value === undefined || value === '' ? 0 : Number(value) - line.effectiveQuantity; }
  protected correctionRows(): { receiptLineId: string; quantity: number }[] { const detail = this.detail(); return (detail?.lines ?? []).flatMap((line) => { const raw = this.correctionValues()[line.id]; if (raw === undefined || raw === '' || Number(raw) === line.effectiveQuantity) return []; return [{ receiptLineId: line.id, quantity: Number(raw) }]; }); }
  protected async submitCorrection(event: Event): Promise<void> {
    event.preventDefault(); const receipt = this.detail(); const reason = this.reason().trim(); const lines = this.correctionRows();
    if (!receipt || !reason || !lines.length || lines.some((line) => !Number.isInteger(line.quantity) || line.quantity < 0)) { this.error.set('Isi alasan dan minimal satu jumlah baru berupa bilangan bulat nol atau lebih.'); return; }
    await this.sendCorrection(receipt.id, reason, lines);
  }
  protected async submitReceipt(): Promise<void> {
    this.error.set('');
    const normalized = new Map<string, { sku: string; quantity: number; keys: number[] }>();
    const invalid = this.draft().filter((line) => !line.variant || !line.product || !/^[1-9]\d*$/.test(line.quantity));
    if (invalid.length) { this.draft.update((rows) => rows.map((line) => invalid.some((item) => item.key === line.key) ? { ...line, error: !line.variant ? 'Pilih SKU terdaftar dari katalog toko.' : 'Jumlah harus bilangan bulat positif.' } : line)); this.error.set('Periksa SKU dan jumlah pada baris yang ditandai. Tidak ada stok yang diubah.'); return; }
    for (const line of this.draft()) { const sku = line.variant!.sku; const old = normalized.get(line.variant!.id); normalized.set(line.variant!.id, { sku, quantity: (old?.quantity ?? 0) + Number(line.quantity), keys: [...(old?.keys ?? []), line.key] }); }
    const body = { lines: [...normalized.values()].map(({ sku, quantity }) => ({ sku, quantity })) };
    await this.sendReceipt(body);
  }
  protected retryReceipt(): void { if (this.pendingRequest) void this.sendReceipt(this.pendingRequest.body, this.pendingRequest.key); }
  protected retryCorrection(): void { if (this.pendingCorrection) void this.postCorrection(this.pendingCorrection); }
  protected async reload(): Promise<void> { this.error.set(''); await this.loadForRoute(); }
  protected async changePage(delta: number): Promise<void> { const next = this.historyPage() + delta; if (next < 0 || next >= this.totalPages()) return; this.historyPage.set(next); await this.loadHistory(next); }

  private syncRoute(): void {
    const path = this.router.url.split('?')[0];
    const view = path.includes('/inventaris/terima-barang') ? 'receive' : path.includes('/inventaris/riwayat-stok') ? 'history' : 'stock';
    this.mode.set(view);
    const parts = path.split('/'); const index = parts.lastIndexOf('riwayat-stok');
    const receiptId = index >= 0 ? parts[index + 1] ?? '' : '';
    const correction = index >= 0 && parts[index + 2] === 'koreksi';
    const routeState = `${view}:${receiptId}:${correction}`;
    if (routeState === this.queryPage) return;
    this.queryPage = routeState; this.receiptIdFromRoute = receiptId; this.error.set(''); this.notice.set(''); this.correcting.set(correction);
    if (receiptId) { this.detail.set(null); this.reason.set(''); this.correctionValues.set({}); }
    void this.loadForRoute();
  }
  private async loadForRoute(): Promise<void> {
    if (this.access.permissionState() !== 'ready') return;
    const permission = this.mode() === 'receive' ? this.canReceive() : this.canRead();
    if (!permission) return;
    if (this.mode() === 'receive') { await this.loadCatalog(); return; }
    if (this.mode() === 'stock') { await this.loadCatalog(); if (!this.selectedProductId() && this.products().length) this.selectProduct(this.products()[0].id); return; }
    if (this.receiptIdFromRoute) { await this.loadReceipt(this.receiptIdFromRoute); await this.loadCatalog(); }
    else await this.loadHistory(this.historyPage());
  }
  private async loadCatalog(): Promise<void> {
    if (this.productsLoading() || this.catalogLoaded) return;
    this.productsLoading.set(true); this.error.set('');
    try {
      const summaries: ProductSummary[] = []; let page = 0; let pages = 1;
      do { const response = await this.access.request<ProductSummary[]>(`catalog/products?page=${page}&size=100`); summaries.push(...response.data); pages = response.meta?.totalPages ?? 1; page++; } while (page < pages);
      const detailed = await Promise.all(summaries.map(async (product) => (await this.access.request<CatalogProduct>(`catalog/products/${encodeURIComponent(product.id)}`)).data));
      this.products.set(detailed); this.catalogLoaded = true;
    } catch (error) { this.fail(error, 'Katalog SKU toko tidak dapat dimuat. Pastikan akun memiliki izin katalog baca.'); }
    finally { this.productsLoading.set(false); }
  }
  private async loadStock(productId: string): Promise<void> {
    this.pageLoading.set(true); this.error.set('');
    try { const response = await this.access.request<ProductStock>(`inventory/products/${encodeURIComponent(productId)}/stock`); this.stock.set(response.data); }
    catch (error) { this.fail(error, 'Saldo produk tidak dapat dimuat.'); }
    finally { this.pageLoading.set(false); }
  }
  private async loadHistory(page: number): Promise<void> {
    this.pageLoading.set(true); this.error.set('');
    try {
      const response = await this.access.request<ReceiptSummary[]>(`inventory/receipts?page=${page}&size=20`);
      const details = await Promise.all(response.data.map((item) => this.access.request<ReceiptDetail>(`inventory/receipts/${encodeURIComponent(item.id)}`).then((result) => result.data)));
      const events: ReceiptEvent[] = details.flatMap((item) => [
        { kind: 'Penerimaan' as const, id: item.id, receiptId: item.id, createdAt: item.createdAt, by: item.receivedBy, summary: `${item.lines.length} SKU · ${item.lines.reduce((sum, line) => sum + line.originalQuantity, 0)} unit` },
        ...item.corrections.map((correction) => ({ kind: 'Koreksi' as const, id: correction.id, receiptId: item.id, createdAt: correction.createdAt, by: correction.correctedBy, summary: correction.lines.map((line) => `${line.delta > 0 ? '+' : ''}${line.delta}`).join(', '), reason: correction.reason })),
      ]).sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
      this.history.set(events); this.totalPages.set(response.meta?.totalPages ?? 1); this.historyPage.set(response.meta?.page ?? page);
    } catch (error) { this.fail(error, 'Riwayat stok tidak dapat dimuat.'); }
    finally { this.pageLoading.set(false); }
  }
  private async loadReceipt(id: string): Promise<void> {
    this.pageLoading.set(true); this.error.set('');
    try { const result = await this.access.request<ReceiptDetail>(`inventory/receipts/${encodeURIComponent(id)}`); this.detail.set(result.data); this.correctionValues.set(Object.fromEntries(result.data.lines.map((line) => [line.id, String(line.effectiveQuantity)]))); }
    catch (error) { this.detail.set(null); this.fail(error, 'Penerimaan tidak ditemukan atau tidak tersedia untuk toko ini.'); }
    finally { this.pageLoading.set(false); }
  }
  private async sendReceipt(body: unknown, key = this.pendingRequest?.key ?? crypto.randomUUID()): Promise<void> {
    this.saving.set(true); this.error.set(''); this.pendingRequest = { key, body };
    try {
      const response = await fetch(this.apiUrl('inventory/receipts'), { method: 'POST', headers: { Authorization: `Bearer ${this.accessToken()}`, 'Content-Type': 'application/json', 'Idempotency-Key': key }, body: JSON.stringify(body), cache: 'no-store' });
      if (!response.ok) throw await this.httpError(response);
      const envelope = await response.json() as { data: Receipt }; const receipt = envelope.data;
      this.pendingRequest = undefined; this.draft.set([{ key: ++this.keyCounter, quantity: '', query: '', open: false, active: 0, error: '' }]); this.notice.set(`Penerimaan ${receipt.id} berhasil dicatat pada ${this.formatDate(receipt.createdAt)}.`); await this.router.navigateByUrl(this.routeFor('riwayat-stok/' + receipt.id));
    } catch (error) {
      if (error instanceof Error && error.message === 'NETWORK') this.error.set('Respons jaringan belum diketahui. Gunakan Coba lagi agar permintaan memakai kunci yang sama.');
      else { this.pendingRequest = undefined; this.fail(error, 'Penerimaan ditolak. Seluruh baris tetap di form dan saldo tidak berubah.'); }
    } finally { this.saving.set(false); }
  }
  private async sendCorrection(receiptId: string, reason: string, lines: { receiptLineId: string; quantity: number }[]): Promise<void> {
    const request = { key: crypto.randomUUID(), receiptId, body: { reason, lines } };
    await this.postCorrection(request);
  }
  private async postCorrection(request: { key: string; receiptId: string; body: { reason: string; lines: { receiptLineId: string; quantity: number }[] } }): Promise<void> {
    this.saving.set(true); this.error.set(''); this.pendingCorrection = request; this.correctionPending.set(true);
    try {
      const response = await fetch(this.apiUrl(`inventory/receipts/${encodeURIComponent(request.receiptId)}/corrections`), { method: 'POST', headers: { Authorization: `Bearer ${this.accessToken()}`, 'Content-Type': 'application/json', 'Idempotency-Key': request.key }, body: JSON.stringify(request.body), cache: 'no-store' });
      if (!response.ok) throw await this.httpError(response);
      const envelope = await response.json() as { data: Correction }; this.pendingCorrection = undefined; this.correctionPending.set(false); this.correcting.set(false); this.notice.set(`Koreksi ${envelope.data.id} tersimpan dengan ${envelope.data.lines.map((line) => `${line.delta > 0 ? '+' : ''}${line.delta}`).join(', ')} unit.`); await this.router.navigateByUrl(this.routeFor(`riwayat-stok/${request.receiptId}`)); await this.loadReceipt(request.receiptId);
    } catch (error) {
      if (error instanceof Error && error.message === 'NETWORK') this.error.set('Respons koreksi belum diketahui. Gunakan Coba lagi agar permintaan memakai kunci yang sama.');
      else { this.pendingCorrection = undefined; this.correctionPending.set(false); this.fail(error, 'Koreksi ditolak. Jika stok akan negatif, tidak ada saldo atau riwayat yang berubah. Periksa jumlah efektif terbaru.'); }
    }
    finally { this.saving.set(false); }
  }
  private patchLine(key: number, patch: Partial<DraftLine>): void { this.draft.update((rows) => rows.map((line) => line.key === key ? { ...line, ...patch } : line)); }
  private fail(error: unknown, fallback: string): void {
    if (error instanceof AccessRequestFailure) this.error.set(error.status === 403 ? 'Akses ditolak. Sesi ini tidak memiliki izin yang diperlukan.' : error.status === 404 ? 'Data tidak ditemukan untuk toko ini.' : error.status === 409 ? 'Konflik saldo: perubahan ditolak karena akan membuat saldo negatif atau bertentangan dengan transaksi lain.' : error.status === 400 ? (error.detail || 'Data tidak valid. Periksa isian tanpa kehilangan perubahan.') : fallback);
    else if (error instanceof Error && error.message === 'NETWORK') this.error.set('Layanan belum dapat dihubungi. Coba muat ulang setelah koneksi pulih.');
    else this.error.set(fallback);
  }
  private async httpError(response: Response): Promise<AccessRequestFailure | Error> { if (response.status === 401) { this.access.unauthorized.next(); return new AccessRequestFailure(401); } let detail = ''; try { const problem = await response.json() as { detail?: string; title?: string }; detail = problem.detail ?? problem.title ?? ''; } catch { /* Keep the status fallback. */ } return new AccessRequestFailure(response.status, detail); }
  private accessToken(): string { return this.access.authorizationToken; }
  private apiUrl(path: string): string { const parts = location.pathname.split('/').filter(Boolean); const prefix = parts[0] && parts[0] !== 'admin' ? `/${encodeURIComponent(parts[0])}` : ''; return `${prefix}/api/v1/${path}`; }
  private routeFor(path: string): string { const parts = location.pathname.split('/').filter(Boolean); const prefix = parts[0] && parts[0] !== 'admin' ? `/${encodeURIComponent(parts[0])}` : ''; return `${prefix}/admin/inventaris/${path}`; }
}
