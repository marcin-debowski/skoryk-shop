import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Observable } from 'rxjs';

import { slugify } from '../../shared/slugify';
import { AdminCategoriesService, Category } from './admin-categories.service';

type TextField = 'name' | 'slug' | 'description' | 'seoTitle' | 'seoDescription';

@Component({
  selector: 'app-admin-categories',
  imports: [ReactiveFormsModule],
  templateUrl: './admin-categories.component.html',
  styleUrl: './admin-categories.component.scss',
})
export class AdminCategoriesComponent {
  private readonly categoriesService = inject(AdminCategoriesService);

  protected readonly categories = signal<Category[]>([]);
  protected readonly loading = signal(true);
  protected readonly listError = signal<string | null>(null);

  /** `null`: nic nie wybrano, `'new'`: nowa kategoria, obiekt: edytowana kategoria. */
  protected readonly editing = signal<Category | 'new' | null>(null);
  protected readonly selectedId = computed(() => {
    const editing = this.editing();
    return editing === null || editing === 'new' ? null : editing.id;
  });
  protected readonly formTitle = computed(() => {
    const editing = this.editing();
    return editing === 'new' ? 'Nowa kategoria' : `Edycja: ${editing?.name}`;
  });

  protected readonly saving = signal(false);
  protected readonly saved = signal(false);
  protected readonly confirmingDelete = signal(false);
  protected readonly formError = signal<string | null>(null);
  protected readonly serverErrors = signal<Partial<Record<TextField, string>>>({});
  protected readonly imageBusy = signal(false);
  protected readonly imageError = signal<string | null>(null);

  protected readonly form = inject(NonNullableFormBuilder).group({
    name: ['', [Validators.required, Validators.maxLength(100)]],
    slug: [
      '',
      [Validators.required, Validators.maxLength(120), Validators.pattern(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)],
    ],
    description: ['', Validators.maxLength(2000)],
    seoTitle: ['', Validators.maxLength(70)],
    seoDescription: ['', Validators.maxLength(160)],
    isVisible: [true],
  });

  /** Czy admin sam zmienił slug. Wtedy przestajemy go generować z nazwy. */
  private slugEdited = false;

  constructor() {
    this.load();

    this.form.controls.name.valueChanges.pipe(takeUntilDestroyed()).subscribe((name) => {
      if (this.editing() === 'new' && !this.slugEdited) {
        this.form.controls.slug.setValue(slugify(name));
      }
    });
  }

  protected startNew(): void {
    if (this.editing() === 'new') {
      this.cancel();
      return;
    }
    this.open('new');
    this.form.reset();
  }

  protected edit(category: Category): void {
    this.open(category);
    this.form.reset({
      name: category.name,
      slug: category.slug,
      description: category.description ?? '',
      seoTitle: category.seoTitle ?? '',
      seoDescription: category.seoDescription ?? '',
      isVisible: category.isVisible,
    });
  }

  protected cancel(): void {
    this.editing.set(null);
    this.confirmingDelete.set(false);
  }

  protected markSlugEdited(): void {
    this.slugEdited = true;
  }

  protected save(): void {
    const editing = this.editing();
    if (editing === null) {
      return;
    }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const request = this.form.getRawValue();
    this.saving.set(true);
    this.saved.set(false);
    this.formError.set(null);
    this.serverErrors.set({});

    const save$ =
      editing === 'new'
        ? this.categoriesService.create(request)
        : this.categoriesService.update(editing.id, request);

    save$.subscribe({
      next: (category) => {
        this.categories.update((list) =>
          editing === 'new' ? [...list, category] : list.map((c) => (c.id === category.id ? category : c)),
        );
        this.edit(category);
        this.saving.set(false);
        this.saved.set(true);
      },
      error: (error: HttpErrorResponse) => {
        this.saving.set(false);
        const errors = error.status === 400 ? error.error?.errors : null;
        if (errors) {
          this.serverErrors.set(firstMessages(errors));
        } else {
          this.formError.set('Nie udało się zapisać kategorii. Spróbuj ponownie.');
        }
      },
    });
  }

  protected remove(): void {
    const editing = this.editing();
    if (editing === null || editing === 'new') {
      return;
    }
    if (!this.confirmingDelete()) {
      this.confirmingDelete.set(true);
      return;
    }

    this.saving.set(true);
    this.categoriesService.delete(editing.id).subscribe({
      next: () => {
        this.categories.update((list) => list.filter((c) => c.id !== editing.id));
        this.editing.set(null);
        this.saving.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.saving.set(false);
        this.confirmingDelete.set(false);
        this.formError.set(
          error.status === 409 && error.error?.detail
            ? error.error.detail
            : 'Nie udało się usunąć kategorii.',
        );
      },
    });
  }

  protected uploadImage(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    const editing = this.editing();
    if (!file || editing === null || editing === 'new') {
      return;
    }
    this.changeImage(this.categoriesService.uploadImage(editing.id, file));
  }

  protected removeImage(): void {
    const editing = this.editing();
    if (editing !== null && editing !== 'new') {
      this.changeImage(this.categoriesService.deleteImage(editing.id));
    }
  }

  protected move(index: number, offset: -1 | 1): void {
    const list = [...this.categories()];
    const target = index + offset;
    if (target < 0 || target >= list.length) {
      return;
    }

    [list[index], list[target]] = [list[target], list[index]];
    this.categories.set(list);
    this.listError.set(null);
    this.categoriesService.reorder(list.map((c) => c.id)).subscribe({
      error: () => {
        this.listError.set('Nie udało się zapisać kolejności.');
        this.load();
      },
    });
  }

  protected errorFor(field: TextField): string | null {
    const serverError = this.serverErrors()[field];
    if (serverError) {
      return serverError;
    }

    const control = this.form.controls[field];
    if (!control.touched || !control.errors) {
      return null;
    }
    if (control.errors['required']) {
      return field === 'name' ? 'Podaj nazwę kategorii.' : 'Podaj adres (slug).';
    }
    if (control.errors['maxlength']) {
      return `Pole może mieć najwyżej ${control.errors['maxlength'].requiredLength} znaków.`;
    }
    if (control.errors['pattern']) {
      return 'Adres może zawierać tylko małe litery a-z, cyfry i pojedyncze myślniki.';
    }
    return null;
  }

  /** Po zmianie zdjęcia podmienia kategorię na liście i w formularzu, bez ruszania wpisanych pól. */
  private changeImage(request: Observable<Category>): void {
    this.imageBusy.set(true);
    this.imageError.set(null);
    request.subscribe({
      next: (category) => {
        this.imageBusy.set(false);
        this.categories.update((list) => list.map((c) => (c.id === category.id ? category : c)));
        this.editing.set(category);
      },
      error: (error: HttpErrorResponse) => {
        this.imageBusy.set(false);
        this.imageError.set(error.error?.errors?.files?.[0] ?? 'Nie udało się zapisać zdjęcia.');
      },
    });
  }

  private open(target: Category | 'new'): void {
    this.editing.set(target);
    this.slugEdited = false;
    this.saved.set(false);
    this.confirmingDelete.set(false);
    this.formError.set(null);
    this.serverErrors.set({});
  }

  private load(): void {
    this.loading.set(true);
    this.categoriesService.getAll().subscribe({
      next: (categories) => {
        this.categories.set(categories);
        this.loading.set(false);
      },
      error: () => {
        this.listError.set('Nie udało się wczytać kategorii.');
        this.loading.set(false);
      },
    });
  }
}

/** Z błędów walidacji API (`{ pole: [komunikaty] }`) bierze pierwszy komunikat każdego pola. */
function firstMessages(errors: Record<string, string[]>): Partial<Record<TextField, string>> {
  return Object.fromEntries(Object.entries(errors).map(([field, messages]) => [field, messages[0]]));
}
