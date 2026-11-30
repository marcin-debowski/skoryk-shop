import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { of, switchMap } from 'rxjs';

import { productCount } from '../../shared/format';
import { ShopCatalogService, ShopCategory, ShopProductCard } from '../catalog/shop-catalog.service';
import { ProductCardComponent } from '../product-card/product-card.component';
import { SeoService } from '../seo.service';

const NEW_PRODUCTS = 8;

@Component({
  selector: 'app-home-page',
  imports: [ProductCardComponent, RouterLink],
  templateUrl: './home-page.component.html',
  styleUrl: './home-page.component.scss',
})
export class HomePageComponent {
  private readonly catalog = inject(ShopCatalogService);

  protected readonly categories = signal<ShopCategory[]>([]);
  protected readonly newProducts = signal<ShopProductCard[]>([]);
  protected readonly productCount = productCount;

  constructor() {
    inject(SeoService).set({
      title: 'SKORYK – sklep internetowy',
      description: 'Sklep internetowy SKORYK. Wysyłka Pocztą Polską i bezpieczne płatności online.',
      path: '/',
    });

    this.catalog.getCategories().subscribe({ next: (categories) => this.categories.set(categories), error: () => {} });

    // Najpierw produkty oznaczone jako „Nowość”, a gdy ich nie ma, po prostu najnowsze.
    this.catalog
      .getProducts({ isNew: true, pageSize: NEW_PRODUCTS })
      .pipe(
        switchMap((page) =>
          page.items.length > 0 ? of(page) : this.catalog.getProducts({ sort: 'newest', pageSize: NEW_PRODUCTS }),
        ),
      )
      .subscribe({ next: (page) => this.newProducts.set(page.items), error: () => {} });
  }
}
