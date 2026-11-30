import { Routes } from '@angular/router';

import { HomePageComponent } from './home-page/home-page.component';
import { NotFoundPageComponent } from './not-found-page/not-found-page.component';
import { ProductListPageComponent } from './product-list-page/product-list-page.component';
import { ProductPageComponent } from './product-page/product-page.component';
import { ShopLayoutComponent } from './shop-layout/shop-layout.component';
import { StaticPageComponent } from './static-page/static-page.component';

/** Strony informacyjne z tabeli `Pages`. Adresy muszą się zgadzać z `app.routes.server.ts`. */
export const STATIC_PAGES = ['regulamin', 'polityka-prywatnosci', 'dostawa-i-platnosci', 'zwroty-i-reklamacje', 'kontakt'];

// Tytuły i meta tagi ustawia SeoService w komponentach, dlatego trasy nie mają `title`.
export const shopRoutes: Routes = [
  {
    path: '',
    component: ShopLayoutComponent,
    children: [
      { path: '', pathMatch: 'full', component: HomePageComponent },
      { path: 'produkty', component: ProductListPageComponent, data: { mode: 'all' } },
      { path: 'kategoria/:slug', component: ProductListPageComponent, data: { mode: 'category' } },
      { path: 'szukaj', component: ProductListPageComponent, data: { mode: 'search' } },
      { path: 'produkt/:slug', component: ProductPageComponent },
      ...STATIC_PAGES.map((slug) => ({ path: slug, component: StaticPageComponent, data: { pageSlug: slug } })),
      { path: '**', component: NotFoundPageComponent },
    ],
  },
];
