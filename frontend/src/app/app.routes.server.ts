import { RenderMode, ServerRoute } from '@angular/ssr';

import { STATIC_PAGES } from './shop/shop.routes';

export const serverRoutes: ServerRoute[] = [
  { path: 'admin', renderMode: RenderMode.Client },
  { path: 'admin/**', renderMode: RenderMode.Client },
  // Strony sklepu renderowane na serwerze przy każdym żądaniu, bo dane (ceny, stany) się zmieniają.
  // Gdy produkt albo kategoria nie istnieje, komponent ustawia kod 404 przez SeoService.
  { path: '', renderMode: RenderMode.Server },
  { path: 'produkty', renderMode: RenderMode.Server },
  { path: 'kategoria/:slug', renderMode: RenderMode.Server },
  { path: 'szukaj', renderMode: RenderMode.Server },
  { path: 'produkt/:slug', renderMode: RenderMode.Server },
  ...STATIC_PAGES.map((path): ServerRoute => ({ path, renderMode: RenderMode.Server })),
  { path: '**', renderMode: RenderMode.Server, status: 404 },
];
