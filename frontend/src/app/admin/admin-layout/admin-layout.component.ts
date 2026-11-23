import { Component, inject } from '@angular/core';
import { Meta } from '@angular/platform-browser';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

import { AdminAuthService } from '../auth/admin-auth.service';

@Component({
  selector: 'app-admin-layout',
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './admin-layout.component.html',
  styleUrl: './admin-layout.component.scss',
})
export class AdminLayoutComponent {
  private readonly router = inject(Router);

  protected readonly auth = inject(AdminAuthService);
  protected readonly navigation = [
    { label: 'Dashboard', link: '/admin', exact: true },
    { label: 'Zamówienia', link: '/admin/zamowienia', exact: false },
    { label: 'Produkty', link: '/admin/produkty', exact: false },
    { label: 'Kategorie', link: '/admin/kategorie', exact: false },
    { label: 'Wysyłka', link: '/admin/wysylka', exact: false },
    { label: 'Płatności', link: '/admin/platnosci', exact: false },
  ];

  constructor() {
    inject(Meta).updateTag({ name: 'robots', content: 'noindex, nofollow' });
  }

  protected logout(): void {
    const goToLogin = () => this.router.navigateByUrl('/admin/logowanie');
    this.auth.logout().subscribe({ next: goToLogin, error: goToLogin });
  }
}
