import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { AdminAuthService } from './admin-auth.service';

describe('AdminAuthService', () => {
  let service: AdminAuthService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(AdminAuthService);
    http = TestBed.inject(HttpTestingController);
    service.admin.set({ email: 'admin@example.com' });
  });

  afterEach(() => http.verify());

  it('clears the admin after logout', () => {
    service.logout().subscribe();
    http.expectOne('/api/admin/auth/logout').flush(null);

    expect(service.admin()).toBeNull();
  });

  it('clears the admin even when the logout request fails', () => {
    service.logout().subscribe({ error: () => {} });
    http.expectOne('/api/admin/auth/logout').flush(null, { status: 500, statusText: 'Server Error' });

    expect(service.admin()).toBeNull();
  });
});
