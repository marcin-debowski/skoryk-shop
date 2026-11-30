import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting, TestRequest } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { AdminProductsComponent } from './admin-products.component';
import { ProductListItem, ProductPage } from './admin-products.service';

describe('AdminProductsComponent', () => {
  let fixture: ComponentFixture<AdminProductsComponent>;
  let http: HttpTestingController;
  let page: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [AdminProductsComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(AdminProductsComponent);
    page = fixture.nativeElement;
    fixture.detectChanges();
    http.expectOne('/api/admin/categories').flush([]);
    productsRequest().flush(result([item('1', 'Kubek', 42), item('2', 'Talerz', 0)], 25));
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  it('shows products with stock and status', () => {
    const rows = [...page.querySelectorAll('tbody tr')];

    expect(rows.length).toBe(2);
    expect(rows[0].textContent).toContain('Kubek');
    expect(rows[0].textContent).toContain('Aktywny');
    expect(rows[1].querySelector('.stock--out')?.textContent).toContain('0 szt.');
    expect(page.textContent).toContain('1–2 z 25');
  });

  it('filters by status and goes back to the first page', () => {
    select(1, 'Draft');

    const req = productsRequest();
    expect(req.request.params.get('status')).toBe('Draft');
    expect(req.request.params.get('page')).toBe('1');
    req.flush(result([], 0));
  });

  it('loads the next page', () => {
    [...page.querySelectorAll('button')].find((b) => b.textContent?.includes('Następna'))!.click();

    const req = productsRequest();
    expect(req.request.params.get('page')).toBe('2');
    req.flush(result([], 25));
  });

  it('changes the status of selected products and reports skipped ones', () => {
    checkbox('Zaznacz wszystkie na stronie').click();
    fixture.detectChanges();
    expect(page.textContent).toContain('Zaznaczono 2');

    button('Zmień status').click();
    fixture.detectChanges();
    button('Zastosuj').click();
    fixture.detectChanges();

    const req = http.expectOne('/api/admin/products/bulk');
    expect(req.request.body).toEqual({ productIds: ['1', '2'], action: 'Status', status: 'Active' });
    req.flush({ updated: 1, skipped: ['Talerz'] });
    productsRequest().flush(result([], 0));
    fixture.detectChanges();

    expect(page.querySelector('[role="status"]')?.textContent).toContain('Pominięto (brak ceny lub danych producenta): Talerz');
    expect(page.textContent).not.toContain('Zaznaczono');
  });

  it('asks for confirmation before deleting selected products', () => {
    checkbox('Zaznacz Kubek').click();
    fixture.detectChanges();

    button('Usuń').click();
    fixture.detectChanges();
    http.expectNone('/api/admin/products/bulk');

    button('Kliknij ponownie, aby usunąć').click();
    const req = http.expectOne('/api/admin/products/bulk');
    expect(req.request.body).toEqual({ productIds: ['1'], action: 'Delete' });
    req.flush({ updated: 1, skipped: [] });
    productsRequest().flush(result([], 0));
  });

  function checkbox(label: string): HTMLInputElement {
    const labelElement = [...page.querySelectorAll('label')].find((l) => l.textContent?.trim() === label);
    return labelElement!.querySelector('input')!;
  }

  function button(text: string): HTMLButtonElement {
    return [...page.querySelectorAll('button')].find((b) => b.textContent?.trim().startsWith(text))!;
  }

  function productsRequest(): TestRequest {
    return http.expectOne((r) => r.url === '/api/admin/products');
  }

  function select(index: number, value: string): void {
    const element = page.querySelectorAll('select')[index];
    element.value = value;
    element.dispatchEvent(new Event('change'));
    fixture.detectChanges();
  }
});

function item(id: string, name: string, stock: number): ProductListItem {
  return { id, name, imageUrl: null, sku: `SKU-${id}`, priceGross: 49, stock, status: 'Active', categories: [], updatedAt: '' };
}

function result(items: ProductListItem[], totalCount: number): ProductPage {
  return { items, totalCount, page: 1, pageSize: 20 };
}
