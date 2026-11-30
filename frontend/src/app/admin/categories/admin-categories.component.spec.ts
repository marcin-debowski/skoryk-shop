import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Category } from './admin-categories.service';
import { AdminCategoriesComponent } from './admin-categories.component';

describe('AdminCategoriesComponent', () => {
  let fixture: ComponentFixture<AdminCategoriesComponent>;
  let http: HttpTestingController;
  let page: HTMLElement;

  const categories: Category[] = [
    category('1', 'Kubki', 'kubki', true),
    category('2', 'Talerze', 'talerze', false),
  ];

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [AdminCategoriesComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(AdminCategoriesComponent);
    page = fixture.nativeElement;
    fixture.detectChanges();
    http.expectOne('/api/admin/categories').flush(categories);
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  it('shows categories from the API', () => {
    const names = [...page.querySelectorAll('.list__name')].map((el) => el.textContent?.trim());

    expect(names).toEqual(['Kubki', 'Talerze ukryta']);
  });

  it('generates the slug from the name of a new category', () => {
    click('+ Nowa kategoria');
    type('input[formControlName="name"]', 'Kubki i filiżanki');

    expect(input('input[formControlName="slug"]').value).toBe('kubki-i-filizanki');
  });

  it('closes the new category form with the cancel button', () => {
    click('+ Nowa kategoria');
    click('Anuluj');

    expect(page.querySelector('form')).toBeNull();
  });

  it('closes the new category form when the add button is clicked again', () => {
    click('+ Nowa kategoria');
    expect(page.querySelector('form')).not.toBeNull();

    click('+ Nowa kategoria');
    expect(page.querySelector('form')).toBeNull();
  });

  it('sends a new category and adds it to the list', () => {
    click('+ Nowa kategoria');
    type('input[formControlName="name"]', 'Dzbanki');
    click('Dodaj kategorię');

    const req = http.expectOne('/api/admin/categories');
    expect(req.request.method).toBe('POST');
    expect(req.request.body.slug).toBe('dzbanki');
    req.flush(category('3', 'Dzbanki', 'dzbanki', true));
    fixture.detectChanges();

    expect(page.querySelectorAll('.list__name').length).toBe(3);
    expect(page.textContent).toContain('Edycja: Dzbanki');
  });

  it('shows a validation error from the API next to the field', () => {
    click('Kubki');
    click('Zapisz zmiany');

    http
      .expectOne('/api/admin/categories/1')
      .flush(
        { errors: { slug: ['Kategoria z takim adresem już istnieje.'] } },
        { status: 400, statusText: 'Bad Request' },
      );
    fixture.detectChanges();

    expect(page.querySelector('.field__error')?.textContent).toContain('Kategoria z takim adresem już istnieje.');
  });

  it('saves the new order after moving a category down', () => {
    page.querySelector<HTMLButtonElement>('[aria-label="Przesuń niżej: Kubki"]')!.click();
    fixture.detectChanges();

    const req = http.expectOne('/api/admin/categories/order');
    expect(req.request.body).toEqual({ categoryIds: ['2', '1'] });
    req.flush(null);
  });

  it('asks for confirmation before deleting', () => {
    click('Kubki');
    click('Usuń kategorię');
    http.expectNone('/api/admin/categories/1');

    click('Kliknij ponownie, aby usunąć');
    http.expectOne('/api/admin/categories/1').flush(null);
    fixture.detectChanges();

    expect(page.querySelectorAll('.list__name').length).toBe(1);
  });

  it('shows why a category cannot be deleted', () => {
    click('Kubki');
    click('Usuń kategorię');
    click('Kliknij ponownie, aby usunąć');
    http.expectOne('/api/admin/categories/1').flush(
      { detail: 'Kategoria ma przypisane produkty (3). Najpierw usuń je z tej kategorii.' },
      { status: 409, statusText: 'Conflict' },
    );
    fixture.detectChanges();

    expect(page.querySelector('[role="alert"]')?.textContent).toContain('przypisane produkty (3)');
    expect(page.querySelectorAll('.list__name').length).toBe(2);
  });

  function click(text: string): void {
    const button = [...page.querySelectorAll('button')].find((b) => b.textContent?.trim().startsWith(text));
    button!.click();
    fixture.detectChanges();
  }

  function input(selector: string): HTMLInputElement {
    return page.querySelector<HTMLInputElement>(selector)!;
  }

  function type(selector: string, value: string): void {
    const element = input(selector);
    element.value = value;
    element.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  }
});

function category(id: string, name: string, slug: string, isVisible: boolean): Category {
  return { id, name, slug, description: null, seoTitle: null, seoDescription: null, isVisible, sortOrder: 0, imageUrl: null };
}
