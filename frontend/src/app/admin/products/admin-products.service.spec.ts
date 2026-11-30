import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { AdminProductsService } from './admin-products.service';

describe('AdminProductsService', () => {
  let service: AdminProductsService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(AdminProductsService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('sends only the filters that are set', () => {
    service.getPage({ search: 'kubek', status: 'Active', categoryId: null, stock: undefined, page: 2 }).subscribe();

    const req = http.expectOne((r) => r.url === '/api/admin/products');
    expect(req.request.params.keys()).toEqual(['search', 'status', 'page']);
    expect(req.request.params.get('page')).toBe('2');
    req.flush({ items: [], totalCount: 0, page: 2, pageSize: 20 });
  });

  it('deletes a product', () => {
    service.delete('1').subscribe();

    const req = http.expectOne('/api/admin/products/1');
    expect(req.request.method).toBe('DELETE');
    req.flush(null);
  });
});
