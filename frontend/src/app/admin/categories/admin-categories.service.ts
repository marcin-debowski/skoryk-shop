import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  isVisible: boolean;
  sortOrder: number;
  imageUrl: string | null;
}

export interface CategoryRequest {
  name: string;
  slug: string;
  description: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  isVisible: boolean;
}

@Injectable({ providedIn: 'root' })
export class AdminCategoriesService {
  private readonly http = inject(HttpClient);
  private readonly url = '/api/admin/categories';

  getAll(): Observable<Category[]> {
    return this.http.get<Category[]>(this.url);
  }

  get(id: string): Observable<Category> {
    return this.http.get<Category>(`${this.url}/${id}`);
  }

  create(request: CategoryRequest): Observable<Category> {
    return this.http.post<Category>(this.url, request);
  }

  update(id: string, request: CategoryRequest): Observable<Category> {
    return this.http.put<Category>(`${this.url}/${id}`, request);
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }

  uploadImage(id: string, file: File): Observable<Category> {
    const body = new FormData();
    body.append('file', file);
    return this.http.post<Category>(`${this.url}/${id}/image`, body);
  }

  deleteImage(id: string): Observable<Category> {
    return this.http.delete<Category>(`${this.url}/${id}/image`);
  }

  reorder(categoryIds: string[]): Observable<void> {
    return this.http.put<void>(`${this.url}/order`, { categoryIds });
  }
}
