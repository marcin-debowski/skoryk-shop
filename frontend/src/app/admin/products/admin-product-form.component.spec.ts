import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';

import { AdminProductFormComponent } from './admin-product-form.component';
import { Product } from './admin-products.service';

describe('AdminProductFormComponent', () => {
  let fixture: ComponentFixture<AdminProductFormComponent>;
  let http: HttpTestingController;
  let page: HTMLElement;

  function create(id?: string): void {
    TestBed.configureTestingModule({
      imports: [AdminProductFormComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(AdminProductFormComponent);
    if (id) {
      fixture.componentRef.setInput('id', id);
    }
    page = fixture.nativeElement;
    fixture.detectChanges();
    http.expectOne('/api/admin/categories').flush([
      { id: 'c1', name: 'Kubki', slug: 'kubki', description: null, seoTitle: null, seoDescription: null, isVisible: true, sortOrder: 0 },
    ]);
    fixture.detectChanges();
  }

  afterEach(() => http.verify());

  it('converts units and sends a new product', () => {
    create();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    type('name', 'Kubek ceramiczny');
    type('sku', 'KUB-1');
    type('price', '49,9');
    type('weightKg', '0,4');
    type('lengthCm', '12,5');
    const categorySelect = page.querySelector<HTMLSelectElement>('.chips__add select')!;
    categorySelect.value = 'c1';
    categorySelect.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    submit();

    const req = http.expectOne('/api/admin/products');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toMatchObject({
      slug: 'kubek-ceramiczny',
      priceGross: 49.9,
      weightGrams: 400,
      lengthMm: 125,
      widthMm: null,
      categoryIds: ['c1'],
    });
    req.flush(product());
    expect(navigate).toHaveBeenCalledWith(['/admin/produkty', 'p1'], { replaceUrl: true });
  });

  it('does not send a form with an invalid price', () => {
    create();
    type('name', 'Kubek');
    type('sku', 'KUB-1');
    type('price', '12,345');
    submit();

    http.expectNone('/api/admin/products');
    expect(page.textContent).toContain('Podaj cenę, np. 49,99.');
  });

  it('loads a product and shows server errors next to the fields', () => {
    create('p1');
    http.expectOne('/api/admin/products/p1').flush(product());
    fixture.detectChanges();

    expect(input('weightKg').value).toBe('0,35');
    expect(input('price').value).toBe('49,00');
    expect(page.textContent).toContain('Kubki');

    submit();
    http
      .expectOne('/api/admin/products/p1')
      .flush(
        { errors: { manufacturerName: ['Podaj nazwę producenta.'], weightGrams: ['Wartość musi być większa od zera.'] } },
        { status: 400, statusText: 'Bad Request' },
      );
    fixture.detectChanges();

    expect(page.textContent).toContain('Podaj nazwę producenta.');
    expect(page.textContent).toContain('Wartość musi być większa od zera.');
  });

  function input(name: string): HTMLInputElement {
    return page.querySelector<HTMLInputElement>(`[formControlName="${name}"]`)!;
  }

  function type(name: string, value: string): void {
    const element = input(name);
    element.value = value;
    element.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  }

  function submit(): void {
    page.querySelector('form')!.dispatchEvent(new Event('submit'));
    fixture.detectChanges();
  }
});

function product(): Product {
  return {
    id: 'p1',
    name: 'Kubek',
    slug: 'kubek',
    sku: 'KUB-1',
    shortDescription: null,
    description: null,
    priceGross: 49,
    vatRate: 23,
    stock: 5,
    weightGrams: 350,
    lengthMm: null,
    widthMm: null,
    heightMm: null,
    manufacturerName: null,
    manufacturerAddress: null,
    manufacturerContact: null,
    responsiblePerson: null,
    safetyInfo: null,
    seoTitle: null,
    seoDescription: null,
    status: 'Draft',
    isNew: false,
    categoryIds: ['c1'],
    images: [],
    createdAt: '',
    updatedAt: '',
  };
}
