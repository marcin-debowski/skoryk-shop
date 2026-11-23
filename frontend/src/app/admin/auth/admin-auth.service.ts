import { HttpClient } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { catchError, finalize, map, Observable, of, tap } from 'rxjs';

export interface AdminUser {
  email: string;
}

@Injectable({ providedIn: 'root' })
export class AdminAuthService {
  private readonly http = inject(HttpClient);

  readonly admin = signal<AdminUser | null>(null);

  login(email: string, password: string): Observable<AdminUser> {
    return this.http
      .post<AdminUser>('/api/admin/auth/login', { email, password })
      .pipe(tap((admin) => this.admin.set(admin)));
  }

  logout(): Observable<void> {
    return this.http
      .post<void>('/api/admin/auth/logout', null)
      .pipe(finalize(() => this.admin.set(null)));
  }

  isLoggedIn(): Observable<boolean> {
    return this.http.get<AdminUser>('/api/admin/auth/me').pipe(
      tap((admin) => this.admin.set(admin)),
      map(() => true),
      catchError(() => {
        this.admin.set(null);
        return of(false);
      }),
    );
  }
}
