import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, ParamMap, Params, Router, RouterLink } from '@angular/router';
import { catchError, combineLatest, map, Observable, of, switchMap } from 'rxjs';

import { formatDecimal, parseDecimal, productCount } from '../../shared/format';
import {
  ShopCatalogService,
  ShopCategory,
  ShopProductPage,
  ShopSort,
} from '../catalog/shop-catalog.service';
import { NotFoundPageComponent } from '../not-found-page/not-found-page.component';
import { ProductCardComponent } from '../product-card/product-card.component';
import { SeoService } from '../seo.service';

/** Ta sama strona obsługuje kategorię, wyniki wyszukiwania i listę wszystkich produktów. */
export type ProductListMode = 'category' | 'search' | 'all';

interface Filters {
  q: string;
  priceMin: number | null;
  priceMax: number | null;
  inStock: boolean;
  sort: ShopSort;
  page: number;
}

interface LoadResult {
  category: ShopCategory | null;
  result: ShopProductPage | null;
  error: boolean;
}

const SORTS: { value: ShopSort; label: string }[] = [
  { value: 'newest', label: 'Najnowsze' },
  { value: 'price_asc', label: 'Cena: rosnąco' },
  { value: 'price_desc', label: 'Cena: malejąco' },
  { value: 'name_asc', label: 'Nazwa: A–Z' },
];

const PAGE_SIZE = 24;

@Component({
  selector: 'app-product-list-page',
  imports: [NotFoundPageComponent, ProductCardComponent, RouterLink],
  templateUrl: './product-list-page.component.html',
  styleUrl: './product-list-page.component.scss',
})
export class ProductListPageComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly catalog = inject(ShopCatalogService);
  private readonly seo = inject(SeoService);

  protected readonly mode: ProductListMode = this.route.snapshot.data['mode'] ?? 'all';
  protected readonly sorts = SORTS;
  protected readonly productCount = productCount;

  protected readonly filters = signal<Filters>(readFilters(this.route.snapshot.queryParamMap));
  protected readonly category = signal<ShopCategory | null>(null);
  protected readonly result = signal<ShopProductPage | null>(null);
  protected readonly notFound = signal(false);
  protected readonly error = signal(false);

  /** Wartości wpisane w panelu filtrów, zanim klient kliknie „Zastosuj”. */
  protected readonly priceMinInput = signal('');
  protected readonly priceMaxInput = signal('');
  protected readonly inStockInput = signal(false);

  protected readonly hasFilters = computed(() => {
    const f = this.filters();
    return f.priceMin !== null || f.priceMax !== null || f.inStock;
  });
  protected readonly pages = computed(() => {
    const result = this.result();
    if (!result) {
      return [];
    }
    const total = Math.ceil(result.totalCount / result.pageSize);
    const start = Math.max(1, Math.min(result.page - 3, total - 6));
    const end = Math.min(total, start + 6);
    return Array.from({ length: Math.max(0, end - start + 1) }, (_, i) => start + i);
  });
  protected readonly totalPages = computed(() => {
    const result = this.result();
    return result ? Math.ceil(result.totalCount / result.pageSize) : 0;
  });

  constructor() {
    combineLatest([this.route.paramMap, this.route.queryParamMap])
      .pipe(
        switchMap(([params, query]) => {
          const filters = readFilters(query);
          this.filters.set(filters);
          this.priceMinInput.set(filters.priceMin === null ? '' : formatDecimal(filters.priceMin));
          this.priceMaxInput.set(filters.priceMax === null ? '' : formatDecimal(filters.priceMax));
          this.inStockInput.set(filters.inStock);
          return this.load(params.get('slug'), filters);
        }),
        takeUntilDestroyed(),
      )
      .subscribe(({ category, result, error }) => {
        this.category.set(category);
        this.result.set(result);
        this.error.set(error);
        this.notFound.set(this.mode === 'category' && !category);
        this.updateSeo();
      });
  }

  protected applyFilters(event: Event): void {
    event.preventDefault();
    this.navigate({
      priceMin: parseDecimal(this.priceMinInput()),
      priceMax: parseDecimal(this.priceMaxInput()),
      inStock: this.inStockInput() || null,
      page: null,
    });
  }

  protected clearFilters(): void {
    this.navigate({ priceMin: null, priceMax: null, inStock: null, page: null });
  }

  protected removeFilter(key: 'priceMin' | 'priceMax' | 'inStock'): void {
    this.navigate({ [key]: null, page: null });
  }

  protected changeSort(event: Event): void {
    const sort = (event.target as HTMLSelectElement).value;
    this.navigate({ sort: sort === 'newest' ? null : sort, page: null });
  }

  protected pageParams(page: number): Params {
    return { ...this.route.snapshot.queryParams, page: page === 1 ? null : page };
  }

  protected formatAmount(value: number): string {
    return formatDecimal(value);
  }

  protected inputValue(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }

  private navigate(params: Params): void {
    this.router.navigate([], { relativeTo: this.route, queryParams: params, queryParamsHandling: 'merge' });
  }

  private load(slug: string | null, filters: Filters): Observable<LoadResult> {
    const category$: Observable<ShopCategory | null> =
      this.mode === 'category' && slug
        ? this.catalog.getCategory(slug).pipe(catchError(() => of(null)))
        : of(null);

    return category$.pipe(
      switchMap((category) => {
        if (this.mode === 'category' && !category) {
          return of({ category: null, result: null, error: false });
        }
        return this.catalog
          .getProducts({
            category: category?.slug,
            q: this.mode === 'search' ? filters.q : null,
            priceMin: filters.priceMin,
            priceMax: filters.priceMax,
            inStock: filters.inStock,
            sort: filters.sort,
            page: filters.page,
            pageSize: PAGE_SIZE,
          })
          .pipe(
            map((result) => ({ category, result, error: false })),
            catchError(() => of({ category, result: null, error: true })),
          );
      }),
    );
  }

  private updateSeo(): void {
    if (this.notFound()) {
      this.seo.notFound();
      return;
    }
    const filters = this.filters();
    const pageSuffix = filters.page > 1 ? ` – strona ${filters.page}` : '';
    const category = this.category();

    if (category) {
      this.seo.set({
        title: `${category.seoTitle || category.name}${pageSuffix} | SKORYK`,
        description: category.seoDescription || category.description,
        path: `/kategoria/${category.slug}${filters.page > 1 ? `?page=${filters.page}` : ''}`,
        image: category.imageUrl,
        noindex: this.hasFilters(),
      });
    } else if (this.mode === 'search') {
      this.seo.set({
        title: filters.q ? `Wyniki wyszukiwania: „${filters.q}” | SKORYK` : 'Wyszukiwanie | SKORYK',
        path: '/szukaj',
        noindex: true,
      });
    } else {
      this.seo.set({
        title: `Wszystkie produkty${pageSuffix} | SKORYK`,
        description: 'Wszystkie produkty w sklepie SKORYK.',
        path: `/produkty${filters.page > 1 ? `?page=${filters.page}` : ''}`,
        noindex: this.hasFilters(),
      });
    }
  }
}

function readFilters(query: ParamMap): Filters {
  const sort = query.get('sort') as ShopSort | null;
  const page = Number(query.get('page'));
  return {
    q: query.get('q')?.trim() ?? '',
    priceMin: parseDecimal(query.get('priceMin') ?? ''),
    priceMax: parseDecimal(query.get('priceMax') ?? ''),
    inStock: query.get('inStock') === 'true',
    sort: SORTS.some((s) => s.value === sort) ? sort! : 'newest',
    page: Number.isInteger(page) && page > 1 ? page : 1,
  };
}
