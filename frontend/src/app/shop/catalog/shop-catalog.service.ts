import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, shareReplay } from 'rxjs';

export interface ShopCategory {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  productCount: number;
  seoTitle: string | null;
  seoDescription: string | null;
}

export interface ShopProductCard {
  id: string;
  name: string;
  slug: string;
  priceGross: number;
  inStock: boolean;
  isNew: boolean;
  imageUrl: string | null;
  categoryName: string | null;
}

export interface ShopProductPage {
  items: ShopProductCard[];
  totalCount: number;
  page: number;
  pageSize: number;
}

export type ShopSort = 'newest' | 'price_asc' | 'price_desc' | 'name_asc';

export interface ShopProductQuery {
  category?: string | null;
  q?: string | null;
  priceMin?: number | null;
  priceMax?: number | null;
  inStock?: boolean | null;
  isNew?: boolean | null;
  sort?: ShopSort | null;
  page?: number | null;
  pageSize?: number | null;
}

export interface ShopProduct {
  id: string;
  name: string;
  slug: string;
  sku: string;
  shortDescription: string | null;
  description: string | null;
  priceGross: number;
  vatRate: number;
  stock: number;
  inStock: boolean;
  isNew: boolean;
  images: { url: string }[];
  categories: { name: string; slug: string }[];
  manufacturerName: string | null;
  manufacturerAddress: string | null;
  manufacturerContact: string | null;
  responsiblePerson: string | null;
  safetyInfo: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
}

export interface PageLink {
  slug: string;
  title: string;
}

export interface ShopPage extends PageLink {
  content: string;
  updatedAt: string;
}

@Injectable({ providedIn: 'root' })
export class ShopCatalogService {
  private readonly http = inject(HttpClient);

  /** Lista kategorii jest potrzebna w nagłówku na każdej stronie, więc pobieramy ją raz. */
  private readonly categories$ = this.http.get<ShopCategory[]>('/api/categories').pipe(shareReplay(1));

  getCategories(): Observable<ShopCategory[]> {
    return this.categories$;
  }

  getCategory(slug: string): Observable<ShopCategory> {
    return this.http.get<ShopCategory>(`/api/categories/${encodeURIComponent(slug)}`);
  }

  getProducts(query: ShopProductQuery): Observable<ShopProductPage> {
    let params = new HttpParams();
    for (const [key, value] of Object.entries(query)) {
      if (value !== null && value !== undefined && value !== '' && value !== false) {
        params = params.set(key, String(value));
      }
    }
    return this.http.get<ShopProductPage>('/api/products', { params });
  }

  getProduct(slug: string): Observable<ShopProduct> {
    return this.http.get<ShopProduct>(`/api/products/${encodeURIComponent(slug)}`);
  }

  getRelated(productId: string): Observable<ShopProductCard[]> {
    return this.http.get<ShopProductCard[]>(`/api/products/${productId}/related`);
  }

  getPages(): Observable<PageLink[]> {
    return this.http.get<PageLink[]>('/api/pages');
  }

  getPage(slug: string): Observable<ShopPage> {
    return this.http.get<ShopPage>(`/api/pages/${encodeURIComponent(slug)}`);
  }
}
