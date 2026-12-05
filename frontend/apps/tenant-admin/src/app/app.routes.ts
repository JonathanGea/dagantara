import { Component } from '@angular/core';
import { Route, Routes } from '@angular/router';
import { ProductPreview } from './features/product-management/product-preview';
import { StaffList } from './features/user-management/staff-list';
import { InventoryPage } from './features/inventory/inventory-page';
import { StoreIdentityPage } from './features/store-settings/store-identity-page';
import { navigation, productsPage, settingsPage } from './layout/navigation';

@Component({
  template: '<p class="text-sm text-neutral-500">Belum ada data contoh di halaman ini.</p>',
})
class SectionPreview {}

const sections: Route[] = navigation.flatMap((group) =>
  group.pages.map((page) => ({
    path: page.path,
    title: `${page.label} | Dagantara`,
    component: page === productsPage || page.path === 'katalog/kategori' ? ProductPreview : page.path.startsWith('inventaris/') ? InventoryPage : page.path === 'tim-akses/staf' ? StaffList : SectionPreview,
    data: { page, group: group.label },
  })),
);

const productDetails: Route[] = [
  { path: `${productsPage.path}/tambah`, title: 'Tambah produk | Dagantara', component: ProductPreview, data: { page: productsPage, group: navigation[0].label } },
  { path: `${productsPage.path}/:productId`, title: 'Detail produk | Dagantara', component: ProductPreview, data: { page: productsPage, group: navigation[0].label } },
];

const adminRoutes: Route[] = [
  { path: '', pathMatch: 'full', redirectTo: productsPage.path },
  ...productDetails,
  { path: 'inventaris/riwayat-stok/:receiptId/koreksi', title: 'Koreksi penerimaan | Dagantara', component: InventoryPage, data: { page: navigation[1].pages[1], group: navigation[1].label } },
  { path: 'inventaris/riwayat-stok/:receiptId', title: 'Detail penerimaan | Dagantara', component: InventoryPage, data: { page: navigation[1].pages[1], group: navigation[1].label } },
  { path: 'tim-akses/staf/tambah', title: 'Tambah staf | Dagantara', component: StaffList, data: { page: navigation[2].pages[0], group: navigation[2].label } },
  { path: 'tim-akses/staf/:id', title: 'Detail staf | Dagantara', component: StaffList, data: { page: navigation[2].pages[0], group: navigation[2].label } },
  { path: 'tim-akses/role/tambah', title: 'Tambah role | Dagantara', component: StaffList, data: { page: navigation[2].pages[1], group: navigation[2].label } },
  { path: 'tim-akses/role/:id/izin', title: 'Ubah izin role | Dagantara', component: StaffList, data: { page: navigation[2].pages[1], group: navigation[2].label } },
  { path: 'tim-akses/role/:id', title: 'Detail role | Dagantara', component: StaffList, data: { page: navigation[2].pages[1], group: navigation[2].label } },
  ...sections,
  {
    path: settingsPage.path,
    title: 'Identitas toko | Dagantara',
    component: StoreIdentityPage,
    data: { page: settingsPage, group: 'Pengaturan' },
  },
];

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'admin' },
  { path: 'admin', children: adminRoutes },
  {
    path: ':shopSlug',
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'admin' },
      { path: 'admin', children: adminRoutes },
    ],
  },
  { path: '**', redirectTo: 'admin' },
];
