import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';

import { ShopCatalogService, ShopCategory } from '../catalog/shop-catalog.service';

@Component({
  selector: 'app-shop-layout',
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './shop-layout.component.html',
  styleUrl: './shop-layout.component.scss',
})
export class ShopLayoutComponent {
  private readonly router = inject(Router);

  protected readonly categories = signal<ShopCategory[]>([]);
  /** Fraza w polu wyszukiwania: po przejściu na `/szukaj?q=…` zostaje wpisana. */
  protected readonly searchQuery = signal('');

  constructor() {
    inject(ShopCatalogService)
      .getCategories()
      .subscribe({ next: (categories) => this.categories.set(categories), error: () => {} });

    this.router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => {
        const tree = this.router.parseUrl(this.router.url);
        const onSearch = tree.root.children['primary']?.segments[0]?.path === 'szukaj';
        this.searchQuery.set(onSearch ? (tree.queryParams['q'] ?? '') : '');
      });
  }

  /** Wyszukiwanie przez router, bez przeładowania strony. Bez JavaScriptu formularz działa zwykłym GET. */
  protected search(event: Event): void {
    event.preventDefault();
    const q = new FormData(event.target as HTMLFormElement).get('q')?.toString().trim() ?? '';
    this.router.navigate(['/szukaj'], { queryParams: q ? { q } : {} });
  }
}
