import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, UrlTree } from '@angular/router';
import { Observable } from 'rxjs';

import { adminAuthGuard } from './admin-auth.guard';

describe('adminAuthGuard', () => {
  let http: HttpTestingController;
  let result: boolean | UrlTree | undefined;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    result = undefined;

    const guard = TestBed.runInInjectionContext(() =>
      adminAuthGuard({} as never, {} as never),
    ) as Observable<boolean | UrlTree>;
    guard.subscribe((value) => (result = value));
  });

  it('allows a logged in admin', () => {
    http.expectOne('/api/admin/auth/me').flush({ email: 'admin@example.com' });

    expect(result).toBe(true);
  });

  it('redirects to the login page when the API returns 401', () => {
    http
      .expectOne('/api/admin/auth/me')
      .flush(null, { status: 401, statusText: 'Unauthorized' });

    expect(TestBed.inject(Router).serializeUrl(result as UrlTree)).toBe('/admin/logowanie');
  });
});
