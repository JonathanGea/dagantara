import { Routes } from '@angular/router';
import { StorefrontPage } from './storefront-page';

export const routes: Routes = [{ path: '**', component: StorefrontPage }];
