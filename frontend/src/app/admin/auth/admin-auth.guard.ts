import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';

import { AdminAuthService } from './admin-auth.service';

export const adminAuthGuard: CanActivateFn = () => {
  const router = inject(Router);

  return inject(AdminAuthService)
    .isLoggedIn()
    .pipe(map((loggedIn) => loggedIn || router.createUrlTree(['/admin/logowanie'])));
};
