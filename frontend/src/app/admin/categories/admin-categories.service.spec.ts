import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { AdminCategoriesService, Category, CategoryRequest } from './admin-categories.service';

describe('AdminCategoriesService', () => {
  let service: AdminCategoriesService;
  let http: HttpTestingController;

  const category: Category = {
    id: '1',
    name: 'Kubki',
    slug: 'kubki',
    description: null,
    seoTitle: null,
    seoDescription: null,
    isVisible: true,
    sortOrder: 0,
    imageUrl: null,
  };
  const request: CategoryRequest = {
    name: 'Kubki',
    slug: 'kubki',
    description: null,
    seoTitle: null,
    seoDescription: null,
    isVisible: true,
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(AdminCategoriesService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('loads all categories', () => {
    let result: Category[] | undefined;
    service.getAll().subscribe((categories) => (result = categories));

    const req = http.expectOne('/api/admin/categories');
    expect(req.request.method).toBe('GET');
    req.flush([category]);

    expect(result).toEqual([category]);
  });

  it('creates a category', () => {
    service.create(request).subscribe();

    const req = http.expectOne('/api/admin/categories');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(request);
    req.flush(category);
  });

  it('updates a category', () => {
    service.update('1', request).subscribe();

    const req = http.expectOne('/api/admin/categories/1');
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual(request);
    req.flush(category);
  });

  it('deletes a category', () => {
    service.delete('1').subscribe();

    const req = http.expectOne('/api/admin/categories/1');
    expect(req.request.method).toBe('DELETE');
    req.flush(null);
  });

  it('sends the new order', () => {
    service.reorder(['2', '1']).subscribe();

    const req = http.expectOne('/api/admin/categories/order');
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ categoryIds: ['2', '1'] });
    req.flush(null);
  });
});
