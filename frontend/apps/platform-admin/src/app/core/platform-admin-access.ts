import { computed, Injectable, signal } from '@angular/core';
import { Subject } from 'rxjs';

interface ApiEnvelope<T> {
  success: boolean;
  data: T;
  meta?: { page: number; size: number; totalElements: number; totalPages: number; first: boolean; last: boolean };
}

export class AccessFailure extends Error {
  constructor(readonly status: number, readonly detail = '', readonly code = '') { super(detail || `HTTP ${status}`); }
}

@Injectable({ providedIn: 'root' })
export class PlatformAdminAccess {
  readonly unauthorized = new Subject<void>();
  private readonly confirmedCodes = signal<string[] | null>(null);
  readonly hasSnapshot = computed(() => this.confirmedCodes() !== null);
  readonly permissionCodes = computed(() => this.permissionState() === 'ready' ? this.confirmedCodes() ?? [] : []);
  retryUrl: string | null = null;
  hasNavigationPermission(code: string): boolean { return this.confirmedCodes()?.includes(code) ?? false; }
  readonly permissionState = signal<'unknown' | 'ready' | 'denied' | 'unavailable'>('unknown');
  readonly username = signal('');
  readonly passwordChangeRequired = signal(false);
  private refreshVersion = 0;
  private pendingRefresh?: Promise<string[]>;
  private readonly tokenValue = signal('');
  private readonly tokenKey = `dagantara.pa.session:${location.host}`;

  constructor() {
    try {
      const raw = sessionStorage.getItem(this.tokenKey);
      if (!raw) return;
      const session = JSON.parse(raw) as { token?: string; username?: string; passwordChangeRequired?: boolean };
      if (!session.token || !session.username) { this.clearSession(); return; }
      this.tokenValue.set(session.token);
      this.username.set(session.username);
      this.passwordChangeRequired.set(session.passwordChangeRequired === true);
    } catch { this.clearSession(); }
  }

  token(): string { return this.tokenValue(); }
  hasPermission(code: string): boolean { return this.permissionState() === 'ready' && this.permissionCodes().includes(code); }

  startSession(token: string, username: string, passwordChangeRequired: boolean): void {
    this.tokenValue.set(token);
    this.username.set(username);
    this.passwordChangeRequired.set(passwordChangeRequired);
    this.clearPermissions();
    this.persistSession();
  }

  clearSession(): void {
    this.tokenValue.set('');
    this.username.set('');
    this.passwordChangeRequired.set(false);
    this.clearPermissions();
    sessionStorage.removeItem(this.tokenKey);
  }

  clearPermissions(): void {
    this.refreshVersion++;
    this.pendingRefresh = undefined;
    this.confirmedCodes.set(null);
    this.retryUrl = null;
    this.permissionState.set('unknown');
  }

  markPasswordChanged(): void {
    this.passwordChangeRequired.set(false);
    this.persistSession();
  }

  refresh(reason: 'navigation' | 'reset' = 'reset'): Promise<string[]> {
    if (reason === 'navigation' && this.pendingRefresh) return this.pendingRefresh;
    if (this.permissionState() !== 'unavailable') this.permissionState.set('unknown');
    const version = ++this.refreshVersion;
    this.pendingRefresh = this.loadPermissions(version);
    return this.pendingRefresh;
  }

  private async loadPermissions(version: number): Promise<string[]> {
    try {
      const result = await this.request<{ permissionCodes: string[] }>('auth/access');
      if (version !== this.refreshVersion) return [];
      const codes = [...new Set(result.data.permissionCodes ?? [])];
      this.confirmedCodes.set(codes);
      this.retryUrl = null;
      this.permissionState.set('ready');
      return codes;
    } catch (error) {
      if (version === this.refreshVersion) {
        if (error instanceof AccessFailure && error.status === 403) {
          this.clearPermissions();
          this.permissionState.set('denied');
          if (error.code === 'PASSWORD_CHANGE_REQUIRED') {
            this.passwordChangeRequired.set(true);
            this.persistSession();
          }
        } else {
          this.permissionState.set('unavailable');
        }
      }
      throw error;
    } finally {
      if (version === this.refreshVersion) this.pendingRefresh = undefined;
    }
  }

  async request<T>(path: string, options: { method?: string; body?: unknown; auth?: boolean } = {}): Promise<{ data: T; meta?: ApiEnvelope<T>['meta'] }> {
    const token = this.token();
    let response: Response;
    try {
      response = await fetch(`/api/v1/${path}`, {
        method: options.method ?? 'GET',
        headers: {
          ...(options.body === undefined ? {} : { 'Content-Type': 'application/json' }),
          ...((options.auth ?? true) && this.token() ? { Authorization: `Bearer ${this.token()}` } : {}),
        },
        body: options.body === undefined ? undefined : JSON.stringify(options.body),
        cache: 'no-store',
      });
    } catch { throw new Error('NETWORK'); }
    if (response.status === 401) {
      if (path !== 'auth/login' && token === this.token()) { this.clearSession(); this.unauthorized.next(); }
      throw new AccessFailure(401);
    }
    if (!response.ok) {
      let detail = '';
      let code = '';
      try {
        const problem = await response.json() as { detail?: string; title?: string; code?: string; errorCode?: string };
        detail = problem.detail?.trim() || problem.title?.trim() || '';
        code = problem.errorCode ?? problem.code ?? '';
      } catch { /* Keep the HTTP status as the stable error signal. */ }
      throw new AccessFailure(response.status, detail, code);
    }
    if (response.status === 204) return { data: undefined as T };
    const envelope = await response.json() as ApiEnvelope<T>;
    return { data: envelope.data, meta: envelope.meta };
  }

  private persistSession(): void {
    sessionStorage.setItem(this.tokenKey, JSON.stringify({ token: this.token(), username: this.username(), passwordChangeRequired: this.passwordChangeRequired() }));
  }
}
