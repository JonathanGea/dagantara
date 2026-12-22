import { PRIMARY_OUTLET, Router } from '@angular/router';

export interface StorefrontRoute {
  prefix: string;
  productId?: string;
  cart?: boolean;
  checkout?: boolean;
  orderId?: string;
  atRoot?: boolean;
  ambiguous?: boolean;
  query: string;
}

export const orderIdPattern = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const shopSlugPattern = /^[a-z0-9][a-z0-9-]{0,62}$/;

export function guestOrderRoute(path: string[]): { prefix: string; orderId: string } | undefined {
  const [first, second, third] = path;
  if (path.length === 3 && shopSlugPattern.test(first) && second === 'orders') {
    return { prefix: '/' + first, orderId: third };
  }
  if (path.length === 2 && first === 'orders' && !['products', 'cart', 'checkout'].includes(second)) {
    return { prefix: '', orderId: second };
  }
  return undefined;
}

export function readStorefrontRoute(router: Router, url: string): StorefrontRoute | undefined {
  const tree = router.parseUrl(url);
  const path = tree.root.children[PRIMARY_OUTLET]?.segments.map(({ path }) => path) ?? [];
  const query = url.split('#', 1)[0].match(/\?.*/)?.[0] ?? '';
  if (path.length === 0) return { prefix: '', atRoot: true, query };

  const [first, second, third] = path;
  if (!shopSlugPattern.test(first) || path.length > 3) return;
  const guestOrder = guestOrderRoute(path);
  if (guestOrder) return { ...guestOrder, query };
  if (first === 'checkout' && path.length === 1) {
    return { prefix: '', checkout: true, ambiguous: true, query };
  }
  if (second === 'checkout' && path.length === 2) {
    return { prefix: '/' + first, checkout: true, query };
  }
  if (first === 'cart' && path.length === 1) return { prefix: '', cart: true, ambiguous: true, query };
  if (second === 'cart' && path.length === 2) {
    return { prefix: '/' + first, cart: true, query };
  }
  if (first === 'products' && path.length <= 2) {
    return { prefix: '', productId: second, ambiguous: !second || second === 'products', query };
  }
  if (path.length === 1) return { prefix: '/' + first, atRoot: true, query };
  if (second === 'products') return { prefix: '/' + first, productId: third, query };
  return;
}
