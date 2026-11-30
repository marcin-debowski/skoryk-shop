import { Routes } from '@angular/router';

import { AdminCategoriesComponent } from './categories/admin-categories.component';
import { AdminLayoutComponent } from './admin-layout/admin-layout.component';
import { AdminLoginComponent } from './admin-login/admin-login.component';
import { AdminPlaceholderComponent } from './admin-placeholder/admin-placeholder.component';
import { AdminProductFormComponent } from './products/admin-product-form.component';
import { AdminProductsComponent } from './products/admin-products.component';
import { adminAuthGuard } from './auth/admin-auth.guard';

const section = (path: string, heading: string) => ({
  path,
  component: AdminPlaceholderComponent,
  title: `${heading} | Panel SKORYK`,
  data: { heading },
});

export const adminRoutes: Routes = [
  { path: 'logowanie', component: AdminLoginComponent, title: 'Logowanie | Panel SKORYK' },
  {
    path: '',
    component: AdminLayoutComponent,
    canActivate: [adminAuthGuard],
    children: [
      section('', 'Dashboard'),
      section('zamowienia', 'Zamówienia'),
      { path: 'produkty', component: AdminProductsComponent, title: 'Produkty | Panel SKORYK' },
      { path: 'produkty/nowy', component: AdminProductFormComponent, title: 'Nowy produkt | Panel SKORYK' },
      { path: 'produkty/:id', component: AdminProductFormComponent, title: 'Produkt | Panel SKORYK' },
      { path: 'kategorie', component: AdminCategoriesComponent, title: 'Kategorie | Panel SKORYK' },
      section('wysylka', 'Ustawienia wysyłki'),
      section('platnosci', 'Ustawienia płatności'),
      { path: '**', redirectTo: '' },
    ],
  },
];
