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
      const workspace = this.router.routerState.snapshot.root.firstChild;
      if (document.visibilityState === 'visible' && workspace?.data['adminWorkspace'] && !this.router.currentNavigation()) {
        void this.router.navigateByUrl(this.access.retryUrl ?? this.router.url, { onSameUrlNavigation: 'reload', replaceUrl: true });
      }
    });
  }

}
