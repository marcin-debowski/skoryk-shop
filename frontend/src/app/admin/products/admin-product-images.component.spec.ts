import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AdminProductImagesComponent } from './admin-product-images.component';
import { ProductImage } from './admin-products.service';

describe('AdminProductImagesComponent', () => {
  let fixture: ComponentFixture<AdminProductImagesComponent>;
  let http: HttpTestingController;
  let page: HTMLElement;

  const images: ProductImage[] = [
    { id: 'a', url: '/uploads/a.png' },
    { id: 'b', url: '/uploads/b.png' },
  ];

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [AdminProductImagesComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(AdminProductImagesComponent);
    fixture.componentRef.setInput('productId', 'p1');
    fixture.componentRef.setInput('images', images);
    page = fixture.nativeElement;
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  it('marks the first image as main', () => {
    expect(page.querySelector('.image--main img')?.getAttribute('src')).toBe('/uploads/a.png');
  });

  it('sends the new order when an image becomes the main one', () => {
    button('Ustaw jako główne zdjęcie 2').click();

    const req = http.expectOne('/api/admin/products/p1/images/order');
    expect(req.request.body).toEqual({ imageIds: ['b', 'a'] });
    req.flush([images[1], images[0]]);
    fixture.detectChanges();

    expect(page.querySelector('.image--main img')?.getAttribute('src')).toBe('/uploads/b.png');
  });

  it('uploads each selected file in a separate request', () => {
    const input = page.querySelector<HTMLInputElement>('input[type="file"]')!;
    const files = [new File(['x'], 'x.png', { type: 'image/png' }), new File(['y'], 'y.png', { type: 'image/png' })];
    Object.defineProperty(input, 'files', { value: files });
    input.dispatchEvent(new Event('change'));

    http.expectOne('/api/admin/products/p1/images').flush([...images, { id: 'c', url: '/uploads/c.png' }]);
    http
      .expectOne('/api/admin/products/p1/images')
      .flush({ errors: { files: ['Plik y.png nie jest zdjęciem JPG, PNG ani WebP.'] } }, { status: 400, statusText: 'Bad Request' });
    fixture.detectChanges();

    expect(page.querySelectorAll('.image').length).toBe(3);
    expect(page.querySelector('[role="alert"]')?.textContent).toContain('y.png');
  });

  function button(label: string): HTMLButtonElement {
    return page.querySelector<HTMLButtonElement>(`[aria-label="${label}"]`)!;
  }
});
