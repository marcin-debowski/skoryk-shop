import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting, TestRequest } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { ShopProductCard } from '../catalog/shop-catalog.service';
import { ProductListPageComponent } from './product-list-page.component';

describe('ProductListPageComponent', () => {
  let http: HttpTestingController;
  let harness: RouterTestingHarness;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([
          { path: 'kategoria/:slug', component: ProductListPageComponent, data: { mode: 'category' } },
          { path: 'szukaj', component: ProductListPageComponent, data: { mode: 'search' } },
        ]),
      ],
    });
    http = TestBed.inject(HttpTestingController);
    harness = await RouterTestingHarness.create();
  });

  afterEach(() => http.verify());

  it('loads the category and its products with filters from the address', async () => {
    await harness.navigateByUrl('/kategoria/kubki?inStock=true&sort=price_asc&page=2');
    http.expectOne('/api/categories/kubki').flush(category());
    const req = productsRequest();
    expect(req.request.params.get('category')).toBe('kubki');
    expect(req.request.params.get('inStock')).toBe('true');
    expect(req.request.params.get('sort')).toBe('price_asc');
    expect(req.request.params.get('page')).toBe('2');
    req.flush({ items: [card('1', 'Kubek')], totalCount: 30, page: 2, pageSize: 24 });
    harness.detectChanges();

    const page: HTMLElement = harness.routeNativeElement!;
    expect(page.querySelector('h1')?.textContent).toContain('Kubki');
    expect(page.textContent).toContain('30 produktów');
    expect(page.querySelector('.chip')?.textContent).toContain('Tylko dostępne');
    expect(page.querySelector('[aria-current="page"].current')?.textContent?.trim()).toBe('2');
  });

  it('applies the price filter by changing the address', async () => {
    await harness.navigateByUrl('/kategoria/kubki');
    http.expectOne('/api/categories/kubki').flush(category());
    productsRequest().flush({ items: [], totalCount: 0, page: 1, pageSize: 24 });
    harness.detectChanges();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    const page: HTMLElement = harness.routeNativeElement!;
    const input = page.querySelector<HTMLInputElement>('#priceMin')!;
    input.value = '10,5';
    input.dispatchEvent(new Event('input'));
    page.querySelector('form')!.dispatchEvent(new Event('submit'));

    expect(navigate).toHaveBeenCalledWith([], expect.objectContaining({
      queryParams: { priceMin: 10.5, priceMax: null, inStock: null, page: null },
      queryParamsHandling: 'merge',
    }));
    expect(page.textContent).toContain('Brak produktów w tej kategorii');
  });

  it('shows the not found page for a missing category', async () => {
    await harness.navigateByUrl('/kategoria/nie-ma');
    http.expectOne('/api/categories/nie-ma').flush(null, { status: 404, statusText: 'Not Found' });
    harness.detectChanges();

    expect(harness.routeNativeElement?.textContent).toContain('Nie znaleźliśmy tej strony');
  });

  it('searches by the phrase from the address', async () => {
    await harness.navigateByUrl('/szukaj?q=kubek');
    const req = productsRequest();
    expect(req.request.params.get('q')).toBe('kubek');
    req.flush({ items: [], totalCount: 0, page: 1, pageSize: 24 });
    harness.detectChanges();

    expect(harness.routeNativeElement?.textContent).toContain('Brak wyników wyszukiwania');
  });

  function productsRequest(): TestRequest {
    return http.expectOne((r) => r.url === '/api/products');
  }
});

function category() {
  return {
    id: 'c1',
    name: 'Kubki',
    slug: 'kubki',
    description: 'Kubki do kawy',
    imageUrl: null,
    productCount: 30,
    seoTitle: null,
    seoDescription: null,
  };
}

function card(id: string, name: string): ShopProductCard {
  return { id, name, slug: name.toLowerCase(), priceGross: 49, inStock: true, isNew: false, imageUrl: null, categoryName: 'Kubki' };
}
