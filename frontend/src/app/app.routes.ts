import { Routes, withComponentInputBinding } from '@angular/router';

export const routerFeatures = [withComponentInputBinding()];

export const routes: Routes = [
  {
    path: 'admin',
    loadChildren: () => import('./admin/admin.routes').then((m) => m.adminRoutes),
  },
  {
    path: '',
    loadChildren: () => import('./shop/shop.routes').then((m) => m.shopRoutes),
  },
];
