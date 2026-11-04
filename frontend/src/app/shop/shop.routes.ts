import { Routes } from '@angular/router';

import { HomePageComponent } from './home-page/home-page.component';
import { NotFoundPageComponent } from './not-found-page/not-found-page.component';
import { ShopLayoutComponent } from './shop-layout/shop-layout.component';

export const shopRoutes: Routes = [
  {
    path: '',
    component: ShopLayoutComponent,
    children: [
      { path: '', pathMatch: 'full', component: HomePageComponent, title: 'SKORYK' },
      { path: '**', component: NotFoundPageComponent, title: 'Nie znaleziono strony | SKORYK' },
    ],
  },
];
