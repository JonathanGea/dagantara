import { inject } from '@angular/core';
import { CanActivateFn, Router, Routes } from '@angular/router';
import { AccessFailure, PlatformAdminAccess } from './app/core/platform-admin-access';
import { LoginPage } from './app/features/access/login-page';
import { AccessMessagePage } from './app/features/access/access-message-page';
import { OperatorDetailPage } from './app/features/operators/operator-detail-page';
import { OperatorListPage } from './app/features/operators/operator-list-page';

const requireOperatorRead: CanActivateFn = async () => {
  const access = inject(PlatformAdminAccess);
  const router = inject(Router);
  if (!access.token()) return router.parseUrl('/login');
  try {
    await access.refresh();
  } catch (error) {
    if (error instanceof AccessFailure && error.status === 403) return router.parseUrl('/denied');
    if (error instanceof AccessFailure && error.status === 401) return router.parseUrl('/login');
    return router.parseUrl('/access-error');
  }
  return access.hasPermission('users.read') ? true : router.parseUrl('/denied');
};

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'login' },
  { path: 'login', title: 'Masuk ke Admin Platform | Dagantara', component: LoginPage },
  { path: 'operators', title: 'Operator platform | Dagantara', component: OperatorListPage, canActivate: [requireOperatorRead] },
  { path: 'operators/:userId', title: 'Detail operator | Dagantara', component: OperatorDetailPage, canActivate: [requireOperatorRead] },
  { path: 'denied', title: 'Akses ditolak | Dagantara', component: AccessMessagePage, data: { kind: 'denied' } },
  { path: 'access-error', title: 'Izin belum dapat dimuat | Dagantara', component: AccessMessagePage, data: { kind: 'error' } },
  { path: '**', redirectTo: 'login' },
];
