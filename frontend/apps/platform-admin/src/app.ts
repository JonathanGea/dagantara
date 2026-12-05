import { Component, inject } from '@angular/core';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, fromEvent } from 'rxjs';
import { PlatformAdminAccess } from './app/core/platform-admin-access';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  template: '<router-outlet />',
})
export class App {
  private readonly router = inject(Router);
  private readonly access = inject(PlatformAdminAccess);

  constructor() {
    this.access.unauthorized.subscribe(() => void this.router.navigateByUrl('/login'));
    this.router.events.pipe(filter((event) => event instanceof NavigationEnd)).subscribe((event) => {
      const url = (event as NavigationEnd).urlAfterRedirects;
      if (this.access.token() && !this.access.passwordChangeRequired() && url.startsWith('/login')) void this.router.navigateByUrl('/operators');
    });
    fromEvent(document, 'visibilitychange').subscribe(() => {
      if (document.visibilityState === 'visible' && (this.router.url.startsWith('/operators') || this.router.url.startsWith('/tenants')) && this.access.token()) {
        void this.refreshVisibleAccess();
      }
    });
  }

  private async refreshVisibleAccess(): Promise<void> {
    try {
      await this.access.refresh();
      if (this.router.url.startsWith('/tenants')) {
        if (!this.access.hasPermission('tenants.read')) await this.router.navigateByUrl('/denied?scope=tenants');
      } else if (!this.access.hasPermission('users.read')) await this.router.navigateByUrl('/denied');
    } catch {
      if (!this.access.token()) await this.router.navigateByUrl('/login');
      else await this.router.navigateByUrl('/access-error');
    }
  }
}
