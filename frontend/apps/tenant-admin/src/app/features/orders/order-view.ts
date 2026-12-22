export const readOrders = 'orders.read';
export const orderIdPattern = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

export interface OrderSummary {
  id: string;
  orderNumber: string;
  createdAt: string;
  transactionStatus: string;
  fulfillmentStatus: string | null;
  totalIdr: number | bigint;
}

export interface OrderView extends OrderSummary {
  buyerName: string;
  buyerPhone: string;
  buyerEmail: string | null;
  subtotalIdr: number | bigint;
  shippingMethod: string;
  shippingFeeIdr: number | bigint;
  paymentMethod: string;
  reservationExpiresAt: string;
  reservationExpired: boolean;
  destination: {
    detail: string;
    village: string | null;
    district: string;
    city: string;
    province: string;
    postalCode: string;
    landmark: string | null;
  };
  items: {
    variantId: string;
    productName: string;
    variantName: string;
    sku: string;
    quantity: number | bigint;
    unitPriceIdr: number | bigint;
    subtotalIdr: number | bigint;
  }[];
  carrier: string | null;
  trackingNumber: string | null;
  proofStatus: string;
  reviewReason: string | null;
}

export interface OrderEvent {
  eventType: string;
  occurredAt: string;
  actorType: string;
  actorId: string | null;
  result: string;
}

export interface OrderPagination {
  page: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
}

export function parseOrderJson(text: string): unknown {
  return JSON.parse(text, (key: string, value: unknown, context?: { source: string }) => {
    if ((key.endsWith('Idr') || key === 'quantity') && typeof value === 'number' && !Number.isSafeInteger(value)) {
      // Use the original JSON integer to preserve every rupiah in a Java long.
      if (!context) throw new Error('Exact order amount unavailable');
      return BigInt(context.source);
    }
    return value;
  });
}

export const rupiah = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
});

export const wib = new Intl.DateTimeFormat('id-ID', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Asia/Jakarta',
});

export const transactionLabels: Record<string, string> = {
  PENDING_PAYMENT: 'Menunggu Pembayaran',
  PAID: 'Dibayar',
  CANCELLED: 'Dibatalkan',
};

export const fulfillmentLabels: Record<string, string> = {
  READY_TO_SHIP: 'Siap Dikirim',
  SHIPPED: 'Dikirim',
  RECEIVED: 'Diterima',
};

export const proofLabels: Record<string, string> = {
  NOT_SUBMITTED: 'Belum ada bukti',
  PENDING: 'Sedang diperiksa',
  CHANGES_REQUESTED: 'Perlu perbaikan',
  APPROVED: 'Disetujui',
};

export const actorLabels: Record<string, string> = {
  GUEST: 'Pembeli tamu',
  STAFF: 'Staf',
  SYSTEM: 'Sistem',
};

export const eventLabels: Record<string, string> = {
  ORDER_CREATED: 'Pesanan dibuat',
  ORDER_RESERVATION_EXPIRED: 'Reservasi kedaluwarsa',
  ORDER_CANCELLED: 'Pesanan dibatalkan',
  ORDER_DISPATCHED: 'Pesanan diserahkan ke kurir',
  ORDER_RECEIVED: 'Penerimaan dicatat',
  PAYMENT_PROOF_RECEIVED: 'Bukti transfer diterima',
  PAYMENT_PROOF_RESUBMITTED: 'Bukti transfer dikirim ulang',
  PAYMENT_CHANGES_REQUESTED: 'Perbaikan bukti diminta',
  PAYMENT_APPROVED: 'Pembayaran disetujui',
};

export const historyResults: Record<string, string> = {
  ...transactionLabels,
  ...fulfillmentLabels,
  ...proofLabels,
  EXPIRED: 'Reservasi kedaluwarsa',
};

export const methodLabels: Record<string, string> = {
  MANUAL_BANK_TRANSFER: 'Transfer Bank Manual',
  REGULAR: 'Reguler',
};
