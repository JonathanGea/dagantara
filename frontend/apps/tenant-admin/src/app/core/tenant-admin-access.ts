import { computed, Injectable, signal } from '@angular/core';
import { Subject } from 'rxjs';

interface ApiEnvelope<T> {
  success: boolean;
  data: T;
  meta?: {
    totalElements: number;
    totalPages: number;
    page: number;
    first: boolean;
    last: boolean;
  };
}

export class AccessRequestFailure extends Error {
  constructor(readonly status: number, readonly detail = '', readonly code = '') {
    super(detail || `HTTP ${status}`);
  }
}

@Injectable({ providedIn: 'root' })
export class TenantAdminAccess {
  readonly unauthorized = new Subject<void>();
  readonly recheckRequested = new Subject<void>();
  readonly storeName = signal('Toko');
  private readonly confirmedCodes = signal<string[] | null>(null);
  readonly hasSnapshot = computed(() => this.confirmedCodes() !== null);
  readonly permissionCodes = computed(() => this.permissionState() === 'ready' ? this.confirmedCodes() ?? [] : []);
  readonly permissionState = signal<'unknown' | 'ready' | 'denied' | 'unavailable'>('unknown');
  private token = '';
  private readonly refreshVersion = signal(0);
  readonly verification = this.refreshVersion.asReadonly();
  private readonly prefix = this.findPrefix();

  setToken(token: string): void {
    this.token = token;
    this.clearPermissions();
  }

  clearSession(): void {
    this.token = '';
    this.clearPermissions();
  }

  hasNavigationPermission(code: string): boolean {
    return this.confirmedCodes()?.includes(code) ?? false;
  }

  clearPermissions(): void {
    this.refreshVersion.update((value) => value + 1);
    this.confirmedCodes.set(null);
    this.permissionState.set('unknown');
  }

  hasPermission(code: string): boolean {
    return this.permissionState() === 'ready' && this.permissionCodes().includes(code);
  }

  get sessionSubject(): string | null {
    if (!this.token) return null;
    try {
      const payload = this.token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      return (JSON.parse(atob(payload)) as { sub?: string }).sub ?? null;
    } catch { return null; }
  }

  get authorizationToken(): string { return this.token; }

  async refresh(): Promise<boolean> {
    this.refreshVersion.update((value) => value + 1);
    const version = this.refreshVersion();
    if (this.permissionState() !== 'unavailable') this.permissionState.set('unknown');
    try {
      const result = await this.request<{ permissionCodes: string[] }>('auth/access', { notifyUnauthorized: false });
      if (version !== this.refreshVersion()) return false;
      this.confirmedCodes.set([...new Set(result.data.permissionCodes ?? [])]);
      this.permissionState.set('ready');
      return true;
    } catch (error) {
      if (version !== this.refreshVersion()) return false;
      if (error instanceof AccessRequestFailure && error.status === 403) {
        this.clearPermissions();
        this.permissionState.set('denied');
      } else {
        this.permissionState.set('unavailable');
      }
      throw error;
    }
  }

  async request<T>(path: string, options: { method?: string; body?: unknown; signal?: AbortSignal; notifyUnauthorized?: boolean; parseJson?: (text: string) => unknown } = {}): Promise<{ data: T; meta?: ApiEnvelope<T>['meta'] }> {
    const token = this.token;
    let response: Response;
    try {
      response = await fetch(`${this.prefix}/api/v1/${path}`, {
        method: options.method ?? 'GET',
        headers: { ...(this.token ? { Authorization: `Bearer ${this.token}` } : {}), ...(options.body === undefined ? {} : { 'Content-Type': 'application/json' }) },
        body: options.body === undefined ? undefined : JSON.stringify(options.body),
        cache: 'no-store',
        signal: options.signal,
      });
    } catch {
      throw new Error('NETWORK');
    }
    if (response.status === 401) {
      if (options.notifyUnauthorized !== false && !options.signal?.aborted && this.token === token) this.unauthorized.next();
      throw new AccessRequestFailure(401);
    }
    if (!response.ok) {
      let detail = '';
      let code = '';
      try {
        const problem = await response.json() as { detail?: string; title?: string; code?: string; errorCode?: string };
        detail = problem.detail?.trim() || problem.title?.trim() || '';
        code = problem.errorCode ?? problem.code ?? '';
      } catch { /* The status still identifies the expected failure. */ }
      throw new AccessRequestFailure(response.status, detail, code);
    }
    const envelope = (options.parseJson ? options.parseJson(await response.text()) : await response.json()) as ApiEnvelope<T>;
    return { data: envelope.data, meta: envelope.meta };
  }

  private findPrefix(): string {
    const parts = location.pathname.split('/').filter(Boolean);
    return parts[0] && parts[0] !== 'admin' ? `/${encodeURIComponent(parts[0])}` : '';
  }
}
