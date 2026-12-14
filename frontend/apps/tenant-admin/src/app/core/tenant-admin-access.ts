import { computed, Injectable, signal } from '@angular/core';
import { Subject } from 'rxjs';

interface ApiEnvelope<T> {
  success: boolean;
  data: T;
  meta?: {
    totalElements: number;
    totalPages: number;
    page: number;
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
  readonly storeName = signal('Toko');
  private readonly confirmedCodes = signal<string[]>([]);
  readonly permissionCodes = computed(() => this.permissionState() === 'ready' ? this.confirmedCodes() : []);
  readonly permissionState = signal<'unknown' | 'ready' | 'denied'>('unknown');
  private token = '';
  private refreshVersion = 0;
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
    return this.confirmedCodes().includes(code);
  }

  clearPermissions(): void {
    this.refreshVersion++;
    this.confirmedCodes.set([]);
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

  async refresh(reason: 'navigation' | 'reset' = 'reset'): Promise<boolean> {
    const version = ++this.refreshVersion;
    if (reason === 'reset') this.confirmedCodes.set([]);
    this.permissionState.set('unknown');
    try {
      const result = await this.request<{ permissionCodes: string[] }>('auth/access');
      if (version !== this.refreshVersion) return false;
      this.confirmedCodes.set([...new Set(result.data.permissionCodes ?? [])]);
      this.permissionState.set('ready');
      return true;
    } catch (error) {
      if (version !== this.refreshVersion) return false;
      this.confirmedCodes.set([]);
      this.permissionState.set(error instanceof AccessRequestFailure && error.status === 403 ? 'denied' : 'unknown');
      throw error;
    }
  }

  async request<T>(path: string, options: { method?: string; body?: unknown } = {}): Promise<{ data: T; meta?: ApiEnvelope<T>['meta'] }> {
    const token = this.token;
    let response: Response;
    try {
      response = await fetch(`${this.prefix}/api/v1/${path}`, {
        method: options.method ?? 'GET',
        headers: { ...(this.token ? { Authorization: `Bearer ${this.token}` } : {}), ...(options.body === undefined ? {} : { 'Content-Type': 'application/json' }) },
        body: options.body === undefined ? undefined : JSON.stringify(options.body),
        cache: 'no-store',
      });
    } catch {
      throw new Error('NETWORK');
    }
    if (response.status === 401) {
      if (this.token === token) this.unauthorized.next();
      throw new AccessRequestFailure(401);
    }
    if (!response.ok) {
      let detail = '';
      let code = '';
      try {
        const problem = await response.json() as { detail?: string; title?: string; errorCode?: string };
        detail = problem.detail?.trim() || problem.title?.trim() || '';
        code = problem.errorCode ?? '';
      } catch { /* The status still identifies the expected failure. */ }
      throw new AccessRequestFailure(response.status, detail, code);
    }
    const envelope = await response.json() as ApiEnvelope<T>;
    return { data: envelope.data, meta: envelope.meta };
  }

  private findPrefix(): string {
    const parts = location.pathname.split('/').filter(Boolean);
    return parts[0] && parts[0] !== 'admin' ? `/${encodeURIComponent(parts[0])}` : '';
  }
}
