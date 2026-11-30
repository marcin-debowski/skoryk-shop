import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { catchError, debounceTime, of, Subject, switchMap } from 'rxjs';

import { formatPrice } from '../../shared/format';
import { AdminCategoriesService, Category } from '../categories/admin-categories.service';
import {
  AdminProductsService,
  PRODUCT_STATUS_LABELS,
  ProductPage,
  ProductQuery,
  ProductStatus,
  StockFilter,
} from './admin-products.service';

const PAGE_SIZE = 20;
const LOW_STOCK = 10;

@Component({
  selector: 'app-admin-products',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './admin-products.component.html',
  styleUrl: './admin-products.component.scss',
})
export class AdminProductsComponent {
  private readonly productsService = inject(AdminProductsService);
  private readonly requests = new Subject<ProductQuery>();

  protected readonly statusLabels = PRODUCT_STATUS_LABELS;
  protected readonly statuses = Object.keys(PRODUCT_STATUS_LABELS) as ProductStatus[];
  protected readonly formatPrice = formatPrice;

  protected readonly search = new FormControl('', { nonNullable: true });
  protected readonly query = signal<ProductQuery>({ page: 1, pageSize: PAGE_SIZE });
  protected readonly result = signal<ProductPage | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly categories = signal<Category[]>([]);

  protected readonly rangeLabel = computed(() => {
    const result = this.result();
    if (!result || result.totalCount === 0) {
      return '0 produktów';
    }
    const from = (result.page - 1) * result.pageSize + 1;
    const to = from + result.items.length - 1;
    return `${from}–${to} z ${result.totalCount}`;
  });
  protected readonly hasPrevious = computed(() => (this.result()?.page ?? 1) > 1);
  protected readonly hasNext = computed(() => {
    const result = this.result();
    return !!result && result.page * result.pageSize < result.totalCount;
  });

  constructor() {
    this.requests
      .pipe(
        switchMap((query) =>
          this.productsService.getPage(query).pipe(
            catchError(() => {
              this.error.set('Nie udało się wczytać produktów.');
              return of(null);
            }),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((result) => {
        this.loading.set(false);
        if (result) {
          this.result.set(result);
        }
      });

    this.search.valueChanges
      .pipe(debounceTime(300), takeUntilDestroyed())
      .subscribe((search) => this.setFilter({ search: search.trim() }));

    inject(AdminCategoriesService)
      .getAll()
      .subscribe({ next: (categories) => this.categories.set(categories), error: () => {} });

    this.load();
  }

  protected setFilter(patch: Partial<ProductQuery>): void {
    this.query.update((query) => ({ ...query, ...patch, page: 1 }));
    this.load();
  }

  protected selectValue(event: Event): string | null {
    return (event.target as HTMLSelectElement).value || null;
  }

  protected filterStatus(event: Event): void {
    this.setFilter({ status: this.selectValue(event) as ProductStatus | null });
  }

  protected filterStock(event: Event): void {
    this.setFilter({ stock: this.selectValue(event) as StockFilter | null });
  }

  protected goToPage(offset: -1 | 1): void {
    this.query.update((query) => ({ ...query, page: (query.page ?? 1) + offset }));
    this.load();
  }

  protected stockLevel(stock: number): 'out' | 'low' | null {
    return stock === 0 ? 'out' : stock < LOW_STOCK ? 'low' : null;
  }

  private load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.requests.next(this.query());
  }
}
