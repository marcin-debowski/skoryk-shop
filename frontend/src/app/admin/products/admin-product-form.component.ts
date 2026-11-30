import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, ElementRef, inject, input, OnInit, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { formatDecimal, parseDecimal } from '../../shared/format';
import { slugify } from '../../shared/slugify';
import { AdminCategoriesService, Category } from '../categories/admin-categories.service';
import {
  AdminProductsService,
  Product,
  PRODUCT_STATUS_LABELS,
  ProductImage,
  ProductRequest,
  ProductStatus,
} from './admin-products.service';
import { AdminProductImagesComponent } from './admin-product-images.component';

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const PRICE_PATTERN = /^\d+([.,]\d{1,2})?$/;
const WEIGHT_PATTERN = /^\d+([.,]\d{1,3})?$/;
const LENGTH_PATTERN = /^\d+([.,]\d)?$/;

/** Pola z API, które w formularzu mają inną nazwę (bo są w innej jednostce). */
const SERVER_FIELDS: Record<string, string> = {
  priceGross: 'price',
  weightGrams: 'weightKg',
  lengthMm: 'lengthCm',
  widthMm: 'widthCm',
  heightMm: 'heightCm',
};

const PATTERN_MESSAGES: Record<string, string> = {
  slug: 'Adres może zawierać tylko małe litery a-z, cyfry i pojedyncze myślniki.',
  price: 'Podaj cenę, np. 49,99.',
  weightKg: 'Podaj wagę w kg, np. 0,4.',
  lengthCm: 'Podaj wymiar w cm, np. 12,5.',
  widthCm: 'Podaj wymiar w cm, np. 12,5.',
  heightCm: 'Podaj wymiar w cm, np. 12,5.',
  stock: 'Podaj liczbę całkowitą.',
};

type Format = 'bold' | 'italic' | 'heading' | 'list' | 'link';

@Component({
  selector: 'app-admin-product-form',
  imports: [AdminProductImagesComponent, ReactiveFormsModule, RouterLink],
  templateUrl: './admin-product-form.component.html',
  styleUrl: './admin-product-form.component.scss',
})
export class AdminProductFormComponent implements OnInit {
  private readonly productsService = inject(AdminProductsService);
  private readonly router = inject(Router);
  private readonly descriptionArea = viewChild<ElementRef<HTMLTextAreaElement>>('descriptionArea');

  /** Id produktu z adresu `/admin/produkty/:id`. Brak oznacza nowy produkt. */
  readonly id = input<string>();

  protected readonly statusLabels = PRODUCT_STATUS_LABELS;
  protected readonly statuses = Object.keys(PRODUCT_STATUS_LABELS) as ProductStatus[];
  protected readonly vatRates = [23, 8, 5, 0];

  protected readonly product = signal<Product | null>(null);
  protected readonly loading = signal(false);
  protected readonly notFound = signal(false);
  protected readonly saving = signal(false);
  protected readonly saved = signal(false);
  protected readonly confirmingDelete = signal(false);
  protected readonly formError = signal<string | null>(null);
  protected readonly serverErrors = signal<Record<string, string>>({});
  protected readonly categories = signal<Category[]>([]);
  protected readonly selectedCategoryIds = signal<string[]>([]);
  protected readonly images = signal<ProductImage[]>([]);

  protected readonly selectedCategories = computed(() => {
    const byId = new Map(this.categories().map((c) => [c.id, c]));
    return this.selectedCategoryIds()
      .map((id) => byId.get(id))
      .filter((c): c is Category => !!c);
  });
  protected readonly availableCategories = computed(() =>
    this.categories().filter((c) => !this.selectedCategoryIds().includes(c.id)),
  );

  protected readonly form = inject(NonNullableFormBuilder).group({
    name: ['', [Validators.required, Validators.maxLength(200)]],
    slug: ['', [Validators.required, Validators.maxLength(220), Validators.pattern(SLUG_PATTERN)]],
    sku: ['', [Validators.required, Validators.maxLength(64)]],
    shortDescription: ['', Validators.maxLength(500)],
    description: ['', Validators.maxLength(20000)],
    price: ['0,00', [Validators.required, Validators.pattern(PRICE_PATTERN)]],
    vatRate: [23],
    stock: ['0', [Validators.required, Validators.pattern(/^\d+$/)]],
    weightKg: ['', Validators.pattern(WEIGHT_PATTERN)],
    lengthCm: ['', Validators.pattern(LENGTH_PATTERN)],
    widthCm: ['', Validators.pattern(LENGTH_PATTERN)],
    heightCm: ['', Validators.pattern(LENGTH_PATTERN)],
    manufacturerName: ['', Validators.maxLength(200)],
    manufacturerAddress: ['', Validators.maxLength(500)],
    manufacturerContact: ['', Validators.maxLength(200)],
    responsiblePerson: ['', Validators.maxLength(500)],
    safetyInfo: ['', Validators.maxLength(5000)],
    seoTitle: ['', Validators.maxLength(70)],
    seoDescription: ['', Validators.maxLength(160)],
    status: ['Draft' as ProductStatus],
    isNew: [false],
  });

  private slugEdited = false;

  constructor() {
    inject(AdminCategoriesService)
      .getAll()
      .subscribe({ next: (categories) => this.categories.set(categories), error: () => {} });

    this.form.controls.name.valueChanges.pipe(takeUntilDestroyed()).subscribe((name) => {
      if (!this.product() && !this.slugEdited) {
        this.form.controls.slug.setValue(slugify(name, 220));
      }
    });
  }

  ngOnInit(): void {
    const id = this.id();
    if (!id) {
      return;
    }
    this.loading.set(true);
    this.productsService.get(id).subscribe({
      next: (product) => {
        this.fill(product);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.notFound.set(true);
      },
    });
  }

  protected markSlugEdited(): void {
    this.slugEdited = true;
  }

  protected addCategory(event: Event): void {
    const select = event.target as HTMLSelectElement;
    if (select.value) {
      this.selectedCategoryIds.update((ids) => [...ids, select.value]);
    }
    select.value = '';
  }

  protected removeCategory(id: string): void {
    this.selectedCategoryIds.update((ids) => ids.filter((x) => x !== id));
  }

  /** Wstawia znaczniki Markdown wokół zaznaczonego tekstu w opisie. */
  protected format(kind: Format): void {
    const area = this.descriptionArea()?.nativeElement;
    if (!area) {
      return;
    }
    const value = area.value;
    const start = area.selectionStart;
    const end = area.selectionEnd;
    const selected = value.slice(start, end) || 'tekst';
    const lineStart = value.lastIndexOf('\n', start - 1) + 1;

    const [before, inserted, after] =
      kind === 'bold'
        ? [value.slice(0, start), `**${selected}**`, value.slice(end)]
        : kind === 'italic'
          ? [value.slice(0, start), `_${selected}_`, value.slice(end)]
          : kind === 'link'
            ? [value.slice(0, start), `[${selected}](https://)`, value.slice(end)]
            : [value.slice(0, lineStart), (kind === 'heading' ? '## ' : '- ') + value.slice(lineStart, end), value.slice(end)];

    this.form.controls.description.setValue(before + inserted + after);
    this.form.controls.description.markAsDirty();
    area.focus();
    area.setSelectionRange(before.length, before.length + inserted.length);
  }

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.formError.set('Popraw zaznaczone pola.');
      return;
    }

    const request = this.toRequest();
    const product = this.product();
    this.saving.set(true);
    this.saved.set(false);
    this.formError.set(null);
    this.serverErrors.set({});

    const save$ = product
      ? this.productsService.update(product.id, request)
      : this.productsService.create(request);

    save$.subscribe({
      next: (savedProduct) => {
        this.saving.set(false);
        this.fill(savedProduct);
        this.saved.set(true);
        if (!product) {
          this.router.navigate(['/admin/produkty', savedProduct.id], { replaceUrl: true });
        }
      },
      error: (error: HttpErrorResponse) => {
        this.saving.set(false);
        const errors: Record<string, string[]> | undefined = error.status === 400 ? error.error?.errors : undefined;
        if (errors) {
          this.serverErrors.set(
            Object.fromEntries(
              Object.entries(errors).map(([field, messages]) => [SERVER_FIELDS[field] ?? field, messages[0]]),
            ),
          );
          this.formError.set('Popraw zaznaczone pola.');
        } else {
          this.formError.set('Nie udało się zapisać produktu. Spróbuj ponownie.');
        }
      },
    });
  }

  protected remove(): void {
    const product = this.product();
    if (!product) {
      return;
    }
    if (!this.confirmingDelete()) {
      this.confirmingDelete.set(true);
      return;
    }

    this.saving.set(true);
    this.productsService.delete(product.id).subscribe({
      next: () => this.router.navigateByUrl('/admin/produkty'),
      error: () => {
        this.saving.set(false);
        this.confirmingDelete.set(false);
        this.formError.set('Nie udało się usunąć produktu.');
      },
    });
  }

  protected errorFor(field: string): string | null {
    const serverError = this.serverErrors()[field];
    if (serverError) {
      return serverError;
    }

    const control = this.form.get(field);
    if (!control?.touched || !control.errors) {
      return null;
    }
    if (control.errors['required']) {
      return 'To pole jest wymagane.';
    }
    if (control.errors['maxlength']) {
      return `Pole może mieć najwyżej ${control.errors['maxlength'].requiredLength} znaków.`;
    }
    if (control.errors['pattern']) {
      return PATTERN_MESSAGES[field] ?? 'Nieprawidłowa wartość.';
    }
    return null;
  }

  private fill(product: Product): void {
    this.product.set(product);
    this.selectedCategoryIds.set(product.categoryIds);
    this.images.set(product.images);
    this.form.reset({
      name: product.name,
      slug: product.slug,
      sku: product.sku,
      shortDescription: product.shortDescription ?? '',
      description: product.description ?? '',
      price: product.priceGross.toFixed(2).replace('.', ','),
      vatRate: product.vatRate,
      stock: String(product.stock),
      weightKg: product.weightGrams === null ? '' : formatDecimal(product.weightGrams / 1000),
      lengthCm: toCm(product.lengthMm),
      widthCm: toCm(product.widthMm),
      heightCm: toCm(product.heightMm),
      manufacturerName: product.manufacturerName ?? '',
      manufacturerAddress: product.manufacturerAddress ?? '',
      manufacturerContact: product.manufacturerContact ?? '',
      responsiblePerson: product.responsiblePerson ?? '',
      safetyInfo: product.safetyInfo ?? '',
      seoTitle: product.seoTitle ?? '',
      seoDescription: product.seoDescription ?? '',
      status: product.status,
      isNew: product.isNew,
    });
  }

  private toRequest(): ProductRequest {
    const value = this.form.getRawValue();
    const weightKg = parseDecimal(value.weightKg);
    return {
      name: value.name,
      slug: value.slug,
      sku: value.sku,
      shortDescription: value.shortDescription || null,
      description: value.description || null,
      priceGross: parseDecimal(value.price) ?? 0,
      vatRate: Number(value.vatRate),
      stock: Number(value.stock),
      weightGrams: weightKg === null ? null : Math.round(weightKg * 1000),
      lengthMm: toMm(value.lengthCm),
      widthMm: toMm(value.widthCm),
      heightMm: toMm(value.heightCm),
      manufacturerName: value.manufacturerName || null,
      manufacturerAddress: value.manufacturerAddress || null,
      manufacturerContact: value.manufacturerContact || null,
      responsiblePerson: value.responsiblePerson || null,
      safetyInfo: value.safetyInfo || null,
      seoTitle: value.seoTitle || null,
      seoDescription: value.seoDescription || null,
      status: value.status,
      isNew: value.isNew,
      categoryIds: this.selectedCategoryIds(),
    };
  }
}

function toCm(mm: number | null): string {
  return mm === null ? '' : formatDecimal(mm / 10);
}

function toMm(cm: string): number | null {
  const value = parseDecimal(cm);
  return value === null ? null : Math.round(value * 10);
}
