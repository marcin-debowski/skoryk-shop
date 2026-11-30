import { provideHttpClient, withFetch } from '@angular/common/http';
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideClientHydration } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';

import { routerFeatures, routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, ...routerFeatures),
    provideClientHydration(),
    // fetch działa też na serwerze (SSR). Odpowiedzi GET z SSR trafiają do przeglądarki przez
    // provideClientHydration, więc przeglądarka nie pobiera tych samych danych drugi raz.
    provideHttpClient(withFetch()),
  ],
};
