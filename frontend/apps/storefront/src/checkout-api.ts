import { readIntegerJson } from './cart-api';
import { isGuestToken } from './guest-order-access';
import { orderIdPattern } from './storefront-route';

export interface Destination {
  detail: string;
  province: string;
  city: string;
  district: string;
  postalCode: string;
  village: string | null;
  landmark: string | null;
}

export interface CheckoutLine {
  variantId: string;
  productName: string;
  variantName: string | null;
  quantity: bigint;
  unitPriceIdr: bigint;
  subtotalIdr: bigint;
}

export interface CheckoutQuote {
  items: CheckoutLine[];
  subtotalIdr: bigint;
  shippingFeeIdr: bigint;
  totalIdr: bigint;
  confirmationFingerprint: string;
}

interface TransferInstructions {
  bankName: string;
  accountNumber: string;
  accountHolder: string;
}

export interface GuestOrder {
  id: string;
  orderNumber: string;
  createdAt: string;
  transactionStatus: string;
  fulfillmentStatus: string | null;
  buyerName: string;
  buyerPhone: string;
  buyerEmail: string | null;
  subtotalIdr: bigint;
  shippingMethod: string;
  shippingFeeIdr: bigint;
  totalIdr: bigint;
  paymentMethod: string;
  transferInstructions: TransferInstructions;
  reservationExpiresAt: string;
  reservationExpired: boolean;
  destination: Destination;
  items: (CheckoutLine & { sku: string })[];
  carrier: string | null;
  trackingNumber: string | null;
  proofStatus: string;
  reviewReason: string | null;
}

export interface CheckoutReceipt {
  order: GuestOrder;
  guestAccessToken: string;
}

export interface CheckoutProblem {
  status: number;
  errorCode?: string;
  latestQuote?: CheckoutQuote;
  violations: string[];
  items: { variantId: string; reason: 'UNAVAILABLE' | 'INSUFFICIENT_STOCK'; availableQuantity?: bigint }[];
}

type Result<T> = { ok: true; data: T } | { ok: false; problem: CheckoutProblem };

const integerKeys = ['quantity', 'availableQuantity', 'unitPriceIdr', 'subtotalIdr', 'shippingFeeIdr', 'totalIdr'];
const maxLong = 9223372036854775807n;
const isLong = (value: unknown): value is bigint => typeof value === 'bigint' && value >= 0n && value <= maxLong;
const isText = (value: unknown): value is string => typeof value === 'string' && !!value.trim();
const isOptionalText = (value: unknown): value is string | null => value === null || typeof value === 'string';
const isInstant = (value: unknown): value is string => isText(value) && Number.isFinite(Date.parse(value));

function isLine(value: unknown): value is CheckoutLine {
  if (!value || typeof value !== 'object') return false;
  const line = value as Partial<CheckoutLine>;
  return isText(line.variantId) && orderIdPattern.test(line.variantId) && isText(line.productName) &&
    (typeof line.variantName === 'string' || line.variantName === null) &&
    isLong(line.quantity) && line.quantity > 0n && isLong(line.unitPriceIdr) && isLong(line.subtotalIdr);
}

function isQuote(value: unknown): value is CheckoutQuote {
  if (!value || typeof value !== 'object') return false;
  const quote = value as Partial<CheckoutQuote>;
  return Array.isArray(quote.items) && quote.items.length > 0 && quote.items.every(isLine) &&
    isLong(quote.subtotalIdr) && isLong(quote.shippingFeeIdr) && isLong(quote.totalIdr) &&
    isText(quote.confirmationFingerprint);
}

function isOrder(value: unknown): value is GuestOrder {
  if (!value || typeof value !== 'object') return false;
  const order = value as Partial<GuestOrder>;
  const transfer = order.transferInstructions;
  const address = order.destination;
  return isText(order.id) && orderIdPattern.test(order.id) && isText(order.orderNumber) &&
    isInstant(order.createdAt) && isText(order.transactionStatus) && isOptionalText(order.fulfillmentStatus) &&
    isText(order.buyerName) && isText(order.buyerPhone) && isOptionalText(order.buyerEmail) &&
    isLong(order.subtotalIdr) && isLong(order.shippingFeeIdr) && isLong(order.totalIdr) &&
    isText(order.shippingMethod) && isText(order.paymentMethod) && isText(order.proofStatus) &&
    !!transfer && isText(transfer.bankName) && isText(transfer.accountNumber) && isText(transfer.accountHolder) &&
    typeof order.reservationExpired === 'boolean' && isInstant(order.reservationExpiresAt) &&
    !!address && isText(address.detail) && isText(address.province) && isText(address.city) &&
    isText(address.district) && isText(address.postalCode) && isOptionalText(address.village) &&
    isOptionalText(address.landmark) && Array.isArray(order.items) && order.items.length > 0 &&
    order.items.every((item) => isLine(item) && isText(item.sku)) &&
    isOptionalText(order.carrier) && isOptionalText(order.trackingNumber) && isOptionalText(order.reviewReason);
}

function isReceipt(value: unknown): value is CheckoutReceipt {
  if (!value || typeof value !== 'object') return false;
  const receipt = value as Partial<CheckoutReceipt>;
  return isOrder(receipt.order) && isGuestToken(receipt.guestAccessToken);
}

function parseProblem(status: number, body: unknown): CheckoutProblem {
  const raw = body && typeof body === 'object' ? body as Record<string, unknown> : {};
  return {
    status,
    errorCode: typeof raw['errorCode'] === 'string' ? raw['errorCode'] : undefined,
    latestQuote: isQuote(raw['latestQuote']) ? raw['latestQuote'] : undefined,
    violations: Array.isArray(raw['violations'])
      ? raw['violations'].flatMap((entry) => typeof entry?.field === 'string' ? [entry.field] : [])
      : [],
    items: Array.isArray(raw['items']) ? raw['items'].flatMap((entry) => {
      if (!entry || !isText(entry.variantId) || !orderIdPattern.test(entry.variantId) ||
          (entry.reason !== 'UNAVAILABLE' && entry.reason !== 'INSUFFICIENT_STOCK')) return [];
      return [{
        variantId: entry.variantId, reason: entry.reason,
        availableQuantity: isLong(entry.availableQuantity) ? entry.availableQuantity : undefined,
      }];
    }) : [],
  };
}

async function checkoutRequest<T>(
  path: string, signal: AbortSignal, accepts: (value: unknown) => value is T, init: RequestInit,
): Promise<Result<T>> {
  try {
    const response = await fetch(path, {
      ...init,
      cache: 'no-store',
      referrerPolicy: 'no-referrer',
      redirect: 'error',
      signal: AbortSignal.any([signal, AbortSignal.timeout(12000)]),
    });
    const body = await response.text().then((raw) => readIntegerJson(raw, integerKeys)).catch(() => null);
    if (!response.ok) return { ok: false, problem: parseProblem(response.status, body) };
    if (accepts(body?.data)) return { ok: true, data: body.data };
  } catch {
    // A failed or unreadable response cannot establish the transaction outcome.
  }
  return { ok: false, problem: parseProblem(0, null) };
}

function post(body: string): RequestInit {
  return {
    method: 'POST', credentials: 'same-origin', body, headers: { 'Content-Type': 'application/json' },
  };
}

export function requestQuote(prefix: string, destination: Destination, signal: AbortSignal) {
  return checkoutRequest(prefix + '/api/v1/storefront/checkout/quote', signal, isQuote,
    post(JSON.stringify({ destination })));
}

export function submitCheckout(prefix: string, payload: string, signal: AbortSignal) {
  return checkoutRequest(prefix + '/api/v1/storefront/checkout', signal, isReceipt, post(payload));
}

export function readGuestOrder(prefix: string, orderId: string, token: string, signal: AbortSignal) {
  return checkoutRequest(`${prefix}/api/v1/orders/${orderId}/guest`, signal,
    (value): value is GuestOrder => isOrder(value) && value.id.toLowerCase() === orderId.toLowerCase(),
    { credentials: 'omit', headers: { 'X-Order-Access': token } });
}

export function isTemporary(problem: CheckoutProblem): boolean {
  return problem.status === 0 || problem.status === 408 || problem.status >= 500;
}
