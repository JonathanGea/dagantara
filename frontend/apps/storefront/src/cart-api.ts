export type CartItemStatus = 'AVAILABLE' | 'INSUFFICIENT_STOCK' | 'UNAVAILABLE';

export interface CartItem {
  productId: string;
  variantId: string;
  productName: string;
  variantLabels: string[];
  quantity: bigint;
  status: CartItemStatus;
  availableQuantity?: bigint;
}

export type CartChange =
  | { variantId: string; quantity: bigint }
  | { variantId: string; quantity?: never };

export type CartResult =
  | { ok: true; items: CartItem[] }
  | { ok: false; status: number; errorCode?: string; availableQuantity?: bigint };

const maxQuantity = 9223372036854775807n;

export function parseQuantity(value: string): bigint | undefined {
  const digits = value.trim().replace(/^0+/, '');
  if (!/^[0-9]{1,19}$/.test(digits)) return;
  const quantity = BigInt(digits);
  return quantity <= maxQuantity ? quantity : undefined;
}

export function cartIncreaseProblem(item: CartItem, quantity: bigint): string {
  if (quantity <= item.quantity) return '';
  if (item.status === 'UNAVAILABLE') return 'Pilihan ini tidak tersedia.';
  return item.availableQuantity !== undefined && quantity > item.availableQuantity
    ? stockProblem(item.availableQuantity)
    : '';
}

export function stockProblem(quantity?: bigint): string {
  return 'Jumlah yang diminta melebihi stok.' + (quantity === undefined ? '' : ` Stok tersedia: ${quantity}.`);
}

export function readIntegerJson(body: string, integerKeys: readonly string[]) {
  return JSON.parse(body, (key, value, context?: { source?: string }) => {
    if (!integerKeys.includes(key) || typeof value !== 'number') return value;
    const source = context?.source;
    if (source !== undefined && /^\d+$/.test(source)) return BigInt(source);
    if (Number.isSafeInteger(value) && value >= 0) return BigInt(value);
    return undefined;
  });
}

function readCartJson(body: string) {
  return readIntegerJson(body, ['quantity', 'availableQuantity']);
}

function isCartItem(value: unknown): value is CartItem {
  if (!value || typeof value !== 'object') return false;
  const item = value as Partial<CartItem>;
  return typeof item.variantId === 'string' && typeof item.productId === 'string' &&
    typeof item.productName === 'string' && Array.isArray(item.variantLabels) &&
    item.variantLabels.every((label) => typeof label === 'string') &&
    typeof item.quantity === 'bigint' && item.quantity > 0n && item.quantity <= maxQuantity &&
    (item.status === 'UNAVAILABLE' ||
      ((item.status === 'AVAILABLE' || item.status === 'INSUFFICIENT_STOCK') &&
        typeof item.availableQuantity === 'bigint' && item.availableQuantity <= maxQuantity));
}

export async function requestCart(prefix: string, signal: AbortSignal, change?: CartChange): Promise<CartResult> {
  const base = prefix + '/api/v1/storefront/cart';
  const quantity = change?.quantity;
  const url = change ? base + '/items/' + encodeURIComponent(change.variantId) : base;
  try {
    const response = await fetch(url, {
      method: change ? (quantity === undefined ? 'DELETE' : 'PUT') : 'GET',
      headers: quantity === undefined ? undefined : { 'Content-Type': 'application/json' },
      // Keep the long as decimal digits on the wire, including values beyond Number.MAX_SAFE_INTEGER.
      body: quantity === undefined ? undefined : `{"quantity":${quantity}}`,
      credentials: 'same-origin',
      cache: 'no-store',
      signal: AbortSignal.any([signal, AbortSignal.timeout(12000)]),
    });
    if (!response.ok) {
      const problem = await response.text().then(readCartJson).catch(() => null);
      return {
        ok: false,
        status: response.status,
        errorCode: typeof problem?.errorCode === 'string' ? problem.errorCode : undefined,
        availableQuantity: typeof problem?.availableQuantity === 'bigint' ? problem.availableQuantity : undefined,
      };
    }
    const items: unknown = readCartJson(await response.text())?.data?.items;
    if (!Array.isArray(items) || !items.every(isCartItem)) return { ok: false, status: 0 };
    return { ok: true, items };
  } catch {
    return { ok: false, status: 0 };
  }
}
