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

function requireAccess(check: (access: PlatformAdminAccess) => boolean, denied = '/denied'): CanActivateFn {
  return async (_route, target) => {
    const access = inject(PlatformAdminAccess);
    const router = inject(Router);
    if (!access.token() || access.passwordChangeRequired()) return router.parseUrl('/login');
    try {
      await access.refresh('navigation');
      return check(access) || router.parseUrl(denied);
    } catch (error) {
      if (access.passwordChangeRequired()) return router.parseUrl('/login');
      if (error instanceof AccessFailure && error.status === 403) return router.parseUrl(denied);
      if (!access.token()) return router.parseUrl('/login');
      if (access.permissionState() !== 'unavailable') return false;
      access.retryUrl = target.url;
      const inWorkspace = router.routerState.snapshot.root.firstChild?.data['adminWorkspace'];
      return inWorkspace && access.hasSnapshot() ? false : router.parseUrl('/access-error');
    }
  };
}

const requireAny = (...codes: string[]) => requireAccess(access => codes.some(code => access.hasPermission(code)));
const requireAll = (...codes: string[]) => requireAccess(access => codes.every(code => access.hasPermission(code)));
const requireTenantRead = requireAccess(access => access.hasPermission('tenants.read'), '/denied?scope=tenants');
const requireOperatorRead = requireAll('users.read');

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'login' },
  { path: 'login', title: 'Masuk ke Admin Platform | Dagantara', component: LoginPage },
  { path: 'ajukan-toko', title: 'Ajukan toko | Dagantara', component: PublicTenantApplicationPage },
  { path: '', component: PlatformShell, data: { adminWorkspace: true }, children: [
    { path: 'denied', title: 'Akses ditolak | Dagantara', component: AccessMessagePage,
      canMatch: [() => inject(PlatformAdminAccess).hasSnapshot()], data: { kind: 'denied', inline: true } },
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
  { path: 'access-error', title: 'Izin belum dapat dimuat | Dagantara', component: AccessMessagePage, data: { kind: 'error' },
    canActivate: [() => {
      const access = inject(PlatformAdminAccess);
      const router = inject(Router);
      return !(access.hasSnapshot() && access.permissionState() === 'unavailable' &&
        router.routerState.snapshot.root.firstChild?.data['adminWorkspace']);
    }] },
  { path: '**', redirectTo: 'login' },
];
