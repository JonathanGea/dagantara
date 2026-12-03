import { Route, Routes } from '@angular/router';
import { StorefrontNotFound, StorefrontPage } from './app';

const storeRoutes: Route[] = [
  { path: '', pathMatch: 'full', redirectTo: 'products' },
  { path: 'products', title: 'Produk | Dagantara', component: StorefrontPage },
  { path: 'products/:productId', title: 'Detail Produk | Dagantara', component: StorefrontPage },
];

export const routes: Routes = [
  ...storeRoutes,
  { path: ':shopSlug', children: storeRoutes },
  { path: '**', component: StorefrontNotFound },
];
