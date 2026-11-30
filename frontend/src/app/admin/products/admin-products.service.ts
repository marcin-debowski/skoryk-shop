import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

export type ProductStatus = 'Draft' | 'Active' | 'Archived';
export type StockFilter = 'low' | 'out';

export const PRODUCT_STATUS_LABELS: Record<ProductStatus, string> = {
  Active: 'Aktywny',
  Draft: 'Szkic',
  Archived: 'Ukryty',
};

export interface ProductImage {
  id: string;
  url: string;
}

export interface ProductListItem {
  id: string;
  name: string;
  imageUrl: string | null;
  sku: string;
  priceGross: number;
  stock: number;
  status: ProductStatus;
  categories: string[];
  updatedAt: string;
}

export interface ProductPage {
  items: ProductListItem[];
  totalCount: number;
  page: number;
  pageSize: number;
}

export interface ProductQuery {
  search?: string;
  status?: ProductStatus | null;
  categoryId?: string | null;
  stock?: StockFilter | null;
  page?: number;
  pageSize?: number;
}

export interface ProductRequest {
  name: string;
  slug: string;
  sku: string;
  shortDescription: string | null;
  description: string | null;
  priceGross: number;
  vatRate: number;
  stock: number;
  weightGrams: number | null;
  lengthMm: number | null;
  widthMm: number | null;
  heightMm: number | null;
  manufacturerName: string | null;
  manufacturerAddress: string | null;
  manufacturerContact: string | null;
  responsiblePerson: string | null;
  safetyInfo: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  status: ProductStatus;
  isNew: boolean;
  categoryIds: string[];
}

export interface Product extends ProductRequest {
  id: string;
  images: ProductImage[];
  createdAt: string;
  updatedAt: string;
}

export type BulkRequest =
  | { productIds: string[]; action: 'Status'; status: ProductStatus }
  | { productIds: string[]; action: 'AddCategories'; categoryIds: string[] }
  | { productIds: string[]; action: 'Delete' };

export interface BulkResult {
  updated: number;
  /** Nazwy produktów, których nie dało się aktywować (brak ceny albo danych GPSR). */
  skipped: string[];
}

@Injectable({ providedIn: 'root' })
export class AdminProductsService {
  private readonly http = inject(HttpClient);
  private readonly url = '/api/admin/products';

  getPage(query: ProductQuery): Observable<ProductPage> {
    let params = new HttpParams();
    for (const [key, value] of Object.entries(query)) {
      if (value !== null && value !== undefined && value !== '') {
        params = params.set(key, String(value));
      }
    }
    return this.http.get<ProductPage>(this.url, { params });
  }

  get(id: string): Observable<Product> {
    return this.http.get<Product>(`${this.url}/${id}`);
  }

  create(request: ProductRequest): Observable<Product> {
    return this.http.post<Product>(this.url, request);
  }

  update(id: string, request: ProductRequest): Observable<Product> {
    return this.http.put<Product>(`${this.url}/${id}`, request);
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }

  bulk(request: BulkRequest): Observable<BulkResult> {
    return this.http.post<BulkResult>(`${this.url}/bulk`, request);
  }

  /** Wysyła jedno zdjęcie i zwraca aktualną listę zdjęć produktu. */
  uploadImage(productId: string, file: File): Observable<ProductImage[]> {
    const body = new FormData();
    body.append('files', file);
    return this.http.post<ProductImage[]>(`${this.url}/${productId}/images`, body);
  }

  deleteImage(productId: string, imageId: string): Observable<ProductImage[]> {
    return this.http.delete<ProductImage[]>(`${this.url}/${productId}/images/${imageId}`);
  }

  reorderImages(productId: string, imageIds: string[]): Observable<ProductImage[]> {
    return this.http.put<ProductImage[]>(`${this.url}/${productId}/images/order`, { imageIds });
  }
}
