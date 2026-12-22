import { Observable, catchError, map, of, startWith } from 'rxjs';
import { fromFetch } from 'rxjs/fetch';

export interface StoreIdentity {
  name: string;
  logoUrl: string | null;
  publicWhatsapp: string | null;
  publicEmail: string | null;
}

export type Availability = 'IN_STOCK' | 'OUT_OF_STOCK';

export interface ProductCard {
  id: string;
  name: string;
  priceIdr: bigint;
  imageUrl: string | null;
  availability: Availability;
}

export interface ProductMedia {
  id: string;
  url: string;
  optionValueIds: string[];
}

export interface ProductDetail {
  id: string;
  name: string;
  priceIdr: bigint;
  description: string | null;
  categories: { id: string; name: string }[];
  primaryCategoryId: string;
  media: ProductMedia[];
  options: { id: string; name: string; values: { id: string; label: string }[] }[];
  variants: { id: string; optionValueIds: string[]; availability: Availability }[];
}

export interface ProductPage {
  data: ProductCard[];
  meta: { page: number; size: number; totalElements: number; first: boolean; last: boolean };
}

export type LoadResult<T> =
  | { status: 'loading' | 'missing' | 'error' }
  | { status: 'ready'; data: T };

export const loading = { status: 'loading' } as const;
const rupiah = new Intl.NumberFormat('id-ID');

export function formatPrice(value: bigint): string {
  return 'Rp' + rupiah.format(value);
}

export function stockLabel(value: Availability): string {
  return value === 'IN_STOCK' ? 'Tersedia' : 'Habis';
}

function get<T>(url: string): Observable<LoadResult<T>> {
  return fromFetch(url, {
    credentials: 'omit',
    cache: 'no-store',
    selector: async (response): Promise<LoadResult<T>> => {
      if (response.status === 404) return { status: 'missing' };
      if (!response.ok) return { status: 'error' };

      // Spring's long prices can exceed the range of a JavaScript number.
      const data: T = JSON.parse(await response.text(), (key, value, context?: { source: string }) =>
        key === 'priceIdr' ? BigInt(context?.source ?? value) : value,
      );
      return { status: 'ready', data };
    },
  }).pipe(catchError(() => of({ status: 'error' } as const)));
}

export function getIdentity(prefix: string): Observable<LoadResult<StoreIdentity>> {
  return get<{ data: StoreIdentity }>(prefix + '/api/v1/storefront/identity').pipe(
    map((result): LoadResult<StoreIdentity> =>
      result.status === 'ready' ? { status: 'ready', data: result.data.data } : result),
    startWith(loading),
  );
}

export function getProducts(
  prefix: string, productId: string | undefined, query: string,
): Observable<LoadResult<ProductPage | ProductDetail>> {
  if (productId !== undefined && !/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(productId)) {
    return of({ status: 'missing' });
  }
  const base = prefix + '/api/v1/storefront/products';
  const result: Observable<LoadResult<ProductPage | ProductDetail>> = productId === undefined
    ? get<ProductPage>(base + query)
    : get<{ data: ProductDetail }>(base + '/' + encodeURIComponent(productId)).pipe(
        map((response) => response.status === 'ready'
          ? { status: 'ready' as const, data: response.data.data }
          : response),
      );
  return result.pipe(startWith(loading));
}
