import { bootstrapApplication } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { App } from './app';
import { routes } from './app.routes';
import { listenForGuestAccess } from './guest-order-access';

listenForGuestAccess();
bootstrapApplication(App, {
  providers: [provideRouter(routes)],
}).catch((error: unknown) => console.error(error));
