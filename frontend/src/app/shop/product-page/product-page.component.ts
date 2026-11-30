import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, map, of, switchMap } from 'rxjs';

import { formatPrice } from '../../shared/format';
import { ShopCatalogService, ShopProduct, ShopProductCard } from '../catalog/shop-catalog.service';
import { MarkdownPipe } from '../markdown.pipe';
import { NotFoundPageComponent } from '../not-found-page/not-found-page.component';
import { ProductCardComponent } from '../product-card/product-card.component';
import { SeoService } from '../seo.service';

type Tab = 'description' | 'gpsr' | 'delivery';

@Component({
  selector: 'app-product-page',
  imports: [MarkdownPipe, NotFoundPageComponent, ProductCardComponent, RouterLink],
  templateUrl: './product-page.component.html',
  styleUrl: './product-page.component.scss',
})
export class ProductPageComponent {
  private readonly catalog = inject(ShopCatalogService);
  private readonly seo = inject(SeoService);

  protected readonly tabs: { id: Tab; label: string }[] = [
    { id: 'description', label: 'Opis' },
    { id: 'gpsr', label: 'Informacje o produkcie' },
    { id: 'delivery', label: 'Dostawa i zwroty' },
  ];

  protected readonly product = signal<ShopProduct | null>(null);
  protected readonly related = signal<ShopProductCard[]>([]);
  protected readonly notFound = signal(false);
  protected readonly selectedImage = signal(0);
  protected readonly tab = signal<Tab>('description');
  protected readonly quantity = signal(1);

  protected readonly price = computed(() => {
    const product = this.product();
    return product ? formatPrice(product.priceGross) : '';
  });
  protected readonly mainImage = computed(() => this.product()?.images[this.selectedImage()]?.url ?? null);

  constructor() {
    inject(ActivatedRoute)
      .paramMap.pipe(
        map((params) => params.get('slug') ?? ''),
        switchMap((slug) => this.catalog.getProduct(slug).pipe(catchError(() => of(null)))),
        takeUntilDestroyed(),
      )
      .subscribe((product) => {
        this.product.set(product);
        this.notFound.set(!product);
        this.selectedImage.set(0);
        this.tab.set('description');
        this.quantity.set(1);
        this.related.set([]);
        if (!product) {
          this.seo.notFound();
          return;
        }
        this.updateSeo(product);
        this.catalog.getRelated(product.id).subscribe({ next: (related) => this.related.set(related), error: () => {} });
      });
  }

  protected changeQuantity(offset: number): void {
    const max = this.product()?.stock ?? 1;
    this.quantity.update((quantity) => Math.min(max, Math.max(1, quantity + offset)));
  }

  protected tabId(tab: Tab): string {
    return `tab-${tab}`;
  }

  /** Strzałki w lewo i w prawo przełączają zakładki, jak w standardowym wzorcu ARIA tabs. */
  protected onTabKey(event: KeyboardEvent): void {
    const offset = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    if (!offset) {
      return;
    }
    const index = this.tabs.findIndex((t) => t.id === this.tab());
    const next = this.tabs[(index + offset + this.tabs.length) % this.tabs.length];
    this.tab.set(next.id);
    (event.currentTarget as HTMLElement).parentElement
      ?.querySelector<HTMLElement>(`#${this.tabId(next.id)}`)
      ?.focus();
  }

  private updateSeo(product: ShopProduct): void {
    const path = `/produkt/${product.slug}`;
    const image = product.images[0]?.url ?? null;
    this.seo.set({
      title: `${product.seoTitle || product.name} | SKORYK`,
      description: product.seoDescription || product.shortDescription,
      path,
      image,
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: product.name,
        sku: product.sku,
        description: product.seoDescription || product.shortDescription || undefined,
        image: product.images.map((i) => this.seo.absolute(i.url)),
        brand: product.manufacturerName ? { '@type': 'Brand', name: product.manufacturerName } : undefined,
        offers: {
          '@type': 'Offer',
          url: this.seo.absolute(path),
          priceCurrency: 'PLN',
          price: product.priceGross.toFixed(2),
          availability: product.inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
        },
      },
    });
  }
}
