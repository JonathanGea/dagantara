import { Subject } from 'rxjs';
import { guestOrderRoute, orderIdPattern } from './storefront-route';

let incoming: { path: string; token?: string } | undefined;
const changes = new Subject<string>();
export const guestAccessChanges = changes.asObservable();

export function listenForGuestAccess(): void {
  captureGuestAccess();
  // Read the fragment before the router observes browser navigation. A fragment-only
  // change must also replace access on a page that the router can keep mounted.
  window.addEventListener('popstate', captureGuestAccess);
  window.addEventListener('hashchange', captureGuestAccess);
}

function captureGuestAccess(event?: Event): void {
  const path = location.pathname.replace(/\/$/, '');
  const route = guestOrderRoute(path.slice(1).split('/'));
  if (!route || !location.hash) {
    if (incoming?.path !== path) incoming = undefined;
    if (route && event?.type === 'popstate') {
      incoming = undefined;
      changes.next(path);
    }
    return;
  }
  const values = new URLSearchParams(location.hash.slice(1)).getAll('access');
  history.replaceState(history.state, '', location.pathname + location.search);
  if (!orderIdPattern.test(route.orderId)) {
    incoming = undefined;
    return;
  }
  incoming = { path, token: values.length === 1 && isGuestToken(values[0]) ? values[0] : undefined };
  changes.next(path);
}

export function isGuestToken(value: unknown): value is string {
  return typeof value === 'string' && /^[A-Za-z0-9_-]{43}$/.test(value);
}

export function takeGuestAccess(path: string): string | undefined {
  if (incoming?.path !== path) return;
  const token = incoming.token;
  incoming = undefined;
  return token;
}

export function handOffGuestAccess(path: string, token: string): void {
  incoming = { path, token };
}

export function guestOrderLink(path: string, token: string): string {
  return new URL(path + '#access=' + encodeURIComponent(token), location.origin).href;
}
