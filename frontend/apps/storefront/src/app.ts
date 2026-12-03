import { Component, Input } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  template: '<router-outlet />',
})
export class App {}

@Component({
  template: `
    <main class="min-h-screen bg-slate-100 px-6 py-16 text-slate-900">
      <section class="mx-auto max-w-2xl rounded-xl bg-white p-8 shadow-sm">
        <p class="text-sm font-medium text-slate-600">Storefront</p>
        @if (productId) {
          <h1 class="mt-2 text-3xl font-semibold">Detail produk</h1>
          <p class="mt-3 text-sm text-slate-600">Produk {{ productId }}</p>
        } @else {
          <h1 class="mt-2 text-3xl font-semibold">Katalog produk</h1>
          <p class="mt-3 text-sm text-slate-600">Rute katalog toko siap digunakan.</p>
        }
      </section>
    </main>
  `,
})
export class StorefrontPage {
  @Input() productId: string | undefined;
}

@Component({
  template: `
    <main class="min-h-screen bg-slate-100 px-6 py-16 text-slate-900">
      <section class="mx-auto max-w-2xl rounded-xl bg-white p-8 shadow-sm">
        <p class="text-sm font-medium text-slate-600">Storefront</p>
        <h1 class="mt-2 text-3xl font-semibold">Halaman tidak ditemukan</h1>
      </section>
    </main>
  `,
})
export class StorefrontNotFound {}
