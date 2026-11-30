import { DOCUMENT } from '@angular/common';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { ShopProduct } from '../catalog/shop-catalog.service';
import { ProductPageComponent } from './product-page.component';

describe('ProductPageComponent', () => {
  let http: HttpTestingController;
  let harness: RouterTestingHarness;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: 'produkt/:slug', component: ProductPageComponent }]),
      ],
    });
    http = TestBed.inject(HttpTestingController);
    harness = await RouterTestingHarness.create();
  });

  afterEach(() => http.verify());

  it('shows the product, sets SEO data and loads related products', async () => {
    await harness.navigateByUrl('/produkt/kubek');
    http.expectOne('/api/products/kubek').flush(product());
    http.expectOne('/api/products/p1/related').flush([]);
    harness.detectChanges();

    const page: HTMLElement = harness.routeNativeElement!;
    expect(page.querySelector('h1')?.textContent).toBe('Kubek');
    expect(page.querySelector('.prose h2')?.textContent).toBe('Opis');
    expect(page.textContent).toContain('zawiera 8% VAT');
    expect(TestBed.inject(Title).getTitle()).toBe('Kubek | SKORYK');
    const jsonLd = TestBed.inject(DOCUMENT).head.querySelector('script[type="application/ld+json"]');
    expect(JSON.parse(jsonLd!.textContent!).offers.price).toBe('49.90');
  });

  it('switches to the GPSR tab', async () => {
    await harness.navigateByUrl('/produkt/kubek');
    http.expectOne('/api/products/kubek').flush(product());
    http.expectOne('/api/products/p1/related').flush([]);
    harness.detectChanges();

    const page: HTMLElement = harness.routeNativeElement!;
    page.querySelector<HTMLButtonElement>('#tab-gpsr')!.click();
    harness.detectChanges();

    expect(page.querySelector('[role="tabpanel"]')?.textContent).toContain('Skoryk sp. z o.o.');
  });

  it('shows the not found page for a missing product', async () => {
    await harness.navigateByUrl('/produkt/nie-ma');
    http.expectOne('/api/products/nie-ma').flush(null, { status: 404, statusText: 'Not Found' });
    harness.detectChanges();

    expect(harness.routeNativeElement?.textContent).toContain('Nie znaleźliśmy tej strony');
    expect(TestBed.inject(Title).getTitle()).toContain('Nie znaleziono strony');
  });
});

function product(): ShopProduct {
  return {
    id: 'p1',
    name: 'Kubek',
    slug: 'kubek',
    sku: 'KUB-1',
    shortDescription: 'Krótki opis',
    description: '## Opis\n\nTreść',
    priceGross: 49.9,
    vatRate: 8,
    stock: 3,
    inStock: true,
    isNew: false,
    images: [],
    categories: [{ name: 'Kubki', slug: 'kubki' }],
    manufacturerName: 'Skoryk sp. z o.o.',
    manufacturerAddress: 'ul. Testowa 1',
    manufacturerContact: 'kontakt@example.com',
    responsiblePerson: null,
    safetyInfo: null,
    seoTitle: null,
    seoDescription: null,
  };
}
