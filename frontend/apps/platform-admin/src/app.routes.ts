import { inject } from '@angular/core';
import { CanActivateFn, Router, Routes } from '@angular/router';
import { AccessFailure, PlatformAdminAccess } from './app/core/platform-admin-access';
import { PlatformShell } from './app/layout/platform-shell';
import { LoginPage } from './app/features/access/login-page';
import { AccessMessagePage } from './app/features/access/access-message-page';
import { OperatorDetailPage } from './app/features/operators/operator-detail-page';
import { OperatorListPage } from './app/features/operators/operator-list-page';
import { OperatorCreatePage } from './app/features/accounts/operator-create-page';
import { RoleListPage, RoleCreatePage, RoleDetailPage } from './app/features/accounts/role-pages';
import { HelpCenterPage } from './app/features/accounts/help-center-page';
import { TenantApplicationListPage, TenantApplicationDetailPage, TenantProvisioningPage, PublicTenantApplicationPage } from './app/features/onboarding/tenant-onboarding-pages';
import { TenantListPage } from './app/features/tenants/tenant-list-page';

const requireOperatorRead: CanActivateFn = async () => {
  const access = inject(PlatformAdminAccess);
  const router = inject(Router);
  if (!access.token()) return router.parseUrl('/login');
  try {
    await access.refresh('navigation');
  } catch (error) {
    if (error instanceof AccessFailure && error.status === 403) return router.parseUrl('/denied');
    if (error instanceof AccessFailure && error.status === 401) return router.parseUrl('/login');
    return router.parseUrl('/access-error');
  }
  return access.hasPermission('users.read') ? true : router.parseUrl('/denied');
};

const requireTenantRead: CanActivateFn = async () => {
  const access = inject(PlatformAdminAccess);
  const router = inject(Router);
  if (!access.token()) return router.parseUrl('/login');
  try {
    await access.refresh('navigation');
    return access.hasPermission('tenants.read') ? true : router.parseUrl('/denied?scope=tenants');
  } catch (error) {
    if (error instanceof AccessFailure && error.status === 403) return router.parseUrl('/denied?scope=tenants');
    if (error instanceof AccessFailure && error.status === 401) return router.parseUrl('/login');
    return router.parseUrl('/access-error');
  }
};

const requireAny = (...permissions: string[]): CanActivateFn => async () => {
  const access = inject(PlatformAdminAccess);
  const router = inject(Router);
  if (!access.token()) return router.parseUrl('/login');
  try {
    await access.refresh('navigation');
    return permissions.some(code => access.hasPermission(code)) ? true : router.parseUrl('/denied');
  } catch (error) {
    if (error instanceof AccessFailure && error.status === 403) return router.parseUrl('/denied');
    if (error instanceof AccessFailure && error.status === 401) return router.parseUrl('/login');
    return router.parseUrl('/access-error');
  }
};

const requireAll = (...permissions: string[]): CanActivateFn => async () => {
  const access = inject(PlatformAdminAccess);
  const router = inject(Router);
  if (!access.token()) return router.parseUrl('/login');
  try {
    await access.refresh('navigation');
    return permissions.every(code => access.hasPermission(code)) ? true : router.parseUrl('/denied');
  } catch (error) {
    if (error instanceof AccessFailure && error.status === 403) return router.parseUrl('/denied');
    if (error instanceof AccessFailure && error.status === 401) return router.parseUrl('/login');
    return router.parseUrl('/access-error');
  }
};

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'login' },
  { path: 'login', title: 'Masuk ke Admin Platform | Dagantara', component: LoginPage },
  { path: 'ajukan-toko', title: 'Ajukan toko | Dagantara', component: PublicTenantApplicationPage },
  { path: '', component: PlatformShell, data: { adminWorkspace: true }, children: [
    { path: 'pengajuan-toko', title: 'Pengajuan toko | Dagantara', component: TenantApplicationListPage, canActivate: [requireAll('tenants.provision')] },
    { path: 'pengajuan-toko/onboarding-langsung', title: 'Onboarding langsung | Dagantara', component: TenantProvisioningPage, canActivate: [requireAll('tenants.provision')] },
    { path: 'pengajuan-toko/:applicationId', title: 'Detail pengajuan toko | Dagantara', component: TenantApplicationDetailPage, canActivate: [requireAll('tenants.provision')] },
    { path: 'tenants', title: 'Tenant | Dagantara', component: TenantListPage, canActivate: [requireTenantRead] },
    { path: 'operators', title: 'Operator platform | Dagantara', component: OperatorListPage, canActivate: [requireOperatorRead] },
    { path: 'operators/new', title: 'Buat operator | Dagantara', component: OperatorCreatePage, canActivate: [requireAll('users.create', 'users.role.assign')] },
    { path: 'operators/:userId', title: 'Detail operator | Dagantara', component: OperatorDetailPage, canActivate: [requireOperatorRead] },
    { path: 'roles', title: 'Role platform | Dagantara', component: RoleListPage, canActivate: [requireAny('users.create', 'users.role.assign', 'roles.create', 'roles.permissions.update')] },
    { path: 'roles/new', title: 'Buat role | Dagantara', component: RoleCreatePage, canActivate: [requireAll('roles.create')] },
    { path: 'roles/:roleId', title: 'Detail role | Dagantara', component: RoleDetailPage, canActivate: [requireAny('users.create', 'users.role.assign', 'roles.create', 'roles.permissions.update')] },
    { path: 'help-center', title: 'Help Center | Dagantara', component: HelpCenterPage, canActivate: [requireAll('tenants.admins.password.reset')] },
  ].map(route => ({ ...route, runGuardsAndResolvers: 'always' as const })) },
  { path: 'denied', title: 'Akses ditolak | Dagantara', component: AccessMessagePage, data: { kind: 'denied' } },
  { path: 'access-error', title: 'Izin belum dapat dimuat | Dagantara', component: AccessMessagePage, data: { kind: 'error' } },
  { path: '**', redirectTo: 'login' },
];
