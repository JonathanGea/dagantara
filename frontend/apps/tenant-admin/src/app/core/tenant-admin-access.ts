import { Injectable, signal } from '@angular/core';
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
  constructor(readonly status: number, readonly detail = '') {
    super(detail || `HTTP ${status}`);
  }
}

@Injectable({ providedIn: 'root' })
export class TenantAdminAccess {
  readonly unauthorized = new Subject<void>();
  readonly storeName = signal('Toko');
  readonly permissionCodes = signal<string[]>([]);
  readonly permissionState = signal<'unknown' | 'ready' | 'denied'>('unknown');
  private token = '';
  private readonly prefix = this.findPrefix();

  setToken(token: string): void {
    this.token = token;
    this.clearPermissions();
  }

  clearSession(): void {
    this.token = '';
    this.clearPermissions();
  }

  clearPermissions(): void {
    this.permissionCodes.set([]);
    this.permissionState.set('unknown');
  }

  setPermissions(codes: string[]): void {
    this.permissionCodes.set([...new Set(codes)]);
    this.permissionState.set('ready');
  }

  setDenied(): void {
    this.permissionCodes.set([]);
    this.permissionState.set('denied');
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

  async refresh(): Promise<string[]> {
    this.clearPermissions();
    try {
      const result = await this.request<{ permissionCodes: string[] }>('auth/access');
      const codes = result.data.permissionCodes ?? [];
      this.setPermissions(codes);
      return codes;
    } catch (error) {
      if (error instanceof AccessRequestFailure && error.status === 403) this.setDenied();
      throw error;
    }
  }

  async request<T>(path: string, options: { method?: string; body?: unknown } = {}): Promise<{ data: T; meta?: ApiEnvelope<T>['meta'] }> {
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
      this.unauthorized.next();
      throw new AccessRequestFailure(401);
    }
    if (!response.ok) {
      let detail = '';
      try {
        const problem = await response.json() as { detail?: string; title?: string };
        detail = problem.detail?.trim() || problem.title?.trim() || '';
      } catch { /* The status still identifies the expected failure. */ }
      throw new AccessRequestFailure(response.status, detail);
    }
    const envelope = await response.json() as ApiEnvelope<T>;
    return { data: envelope.data, meta: envelope.meta };
  }

  private findPrefix(): string {
    const parts = location.pathname.split('/').filter(Boolean);
    return parts[0] && parts[0] !== 'admin' ? `/${encodeURIComponent(parts[0])}` : '';
  }
}
