import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { catchError, debounceTime, of, Subject, switchMap } from 'rxjs';

import { formatPrice } from '../../shared/format';
import { AdminCategoriesService, Category } from '../categories/admin-categories.service';
import {
  AdminProductsService,
  BulkRequest,
  BulkResult,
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
  protected readonly selectedIds = signal<string[]>([]);
  protected readonly allSelected = computed(() => {
    const items = this.result()?.items ?? [];
    return items.length > 0 && items.every((item) => this.selectedIds().includes(item.id));
  });
  protected readonly bulkPanel = signal<'status' | 'categories' | null>(null);
  protected readonly bulkStatus = signal<ProductStatus>('Active');
  protected readonly bulkCategoryId = signal<string>('');
  protected readonly confirmingBulkDelete = signal(false);
  protected readonly bulkBusy = signal(false);
  protected readonly bulkNotice = signal<string | null>(null);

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

  protected toggle(id: string): void {
    this.selectedIds.update((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));
    this.confirmingBulkDelete.set(false);
  }

  protected toggleAll(): void {
    const pageIds = (this.result()?.items ?? []).map((item) => item.id);
    this.selectedIds.update((ids) =>
      this.allSelected() ? ids.filter((id) => !pageIds.includes(id)) : [...new Set([...ids, ...pageIds])],
    );
    this.confirmingBulkDelete.set(false);
  }

  protected openBulkPanel(panel: 'status' | 'categories'): void {
    this.bulkPanel.update((current) => (current === panel ? null : panel));
    this.confirmingBulkDelete.set(false);
  }

  protected applyBulkStatus(): void {
    const status = this.bulkStatus();
    this.runBulk({ productIds: this.selectedIds(), action: 'Status', status }, (result) => {
      const changed = `Zmieniono status: ${result.updated}.`;
      return result.skipped.length > 0
        ? `${changed} Pominięto (brak ceny lub danych producenta): ${result.skipped.join(', ')}.`
        : changed;
    });
  }

  protected applyBulkCategory(): void {
    const categoryId = this.bulkCategoryId();
    if (!categoryId) {
      return;
    }
    this.runBulk(
      { productIds: this.selectedIds(), action: 'AddCategories', categoryIds: [categoryId] },
      (result) => `Przypisano kategorię do produktów: ${result.updated}.`,
    );
  }

  protected bulkDelete(): void {
    if (!this.confirmingBulkDelete()) {
      this.confirmingBulkDelete.set(true);
      return;
    }
    this.runBulk(
      { productIds: this.selectedIds(), action: 'Delete' },
      (result) => `Usunięto produkty: ${result.updated}.`,
    );
  }

  protected stockLevel(stock: number): 'out' | 'low' | null {
    return stock === 0 ? 'out' : stock < LOW_STOCK ? 'low' : null;
  }

  private runBulk(request: BulkRequest, describe: (result: BulkResult) => string): void {
    this.bulkBusy.set(true);
    this.bulkNotice.set(null);
    this.error.set(null);
    this.productsService.bulk(request).subscribe({
      next: (result) => {
        this.bulkBusy.set(false);
        this.bulkNotice.set(describe(result));
        this.selectedIds.set([]);
        this.bulkPanel.set(null);
        this.confirmingBulkDelete.set(false);
        this.load();
      },
      error: () => {
        this.bulkBusy.set(false);
        this.confirmingBulkDelete.set(false);
        this.error.set('Nie udało się wykonać akcji na zaznaczonych produktach.');
      },
    });
  }

  private load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.requests.next(this.query());
  }
}
