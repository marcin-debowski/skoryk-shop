import { DOCUMENT } from '@angular/common';
import { inject, Injectable, RESPONSE_INIT } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';

export interface PageSeo {
  title: string;
  description?: string | null;
  /** Ścieżka kanonicznego adresu, np. `/produkt/kubek`. */
  path: string;
  image?: string | null;
  /** Strony, których nie chcemy w wynikach wyszukiwania (np. wyniki wyszukiwarki). */
  noindex?: boolean;
  /** Dane strukturalne schema.org (JSON-LD). */
  jsonLd?: object | null;
}

const SHOP_NAME = 'SKORYK';

/** Tytuł, meta tagi, adres kanoniczny i dane strukturalne strony sklepu. Działa też w SSR. */
@Injectable({ providedIn: 'root' })
export class SeoService {
  private readonly document = inject(DOCUMENT);
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);
  private readonly responseInit = inject(RESPONSE_INIT, { optional: true });

  set(seo: PageSeo): void {
    const url = this.absolute(seo.path);
    const description = seo.description?.trim() || null;

    this.title.setTitle(seo.title);
    this.setMeta('description', description);
    this.meta.updateTag({ name: 'robots', content: seo.noindex ? 'noindex, follow' : 'index, follow' });
    this.meta.updateTag({ property: 'og:site_name', content: SHOP_NAME });
    this.meta.updateTag({ property: 'og:title', content: seo.title });
    this.meta.updateTag({ property: 'og:url', content: url });
    this.meta.updateTag({ property: 'og:type', content: seo.jsonLd ? 'product' : 'website' });
    this.setMeta('og:description', description, 'property');
    this.setMeta('og:image', seo.image ? this.absolute(seo.image) : null, 'property');
    this.setCanonical(url);
    this.setJsonLd(seo.jsonLd ?? null);
  }

  /** Strona nie istnieje: tytuł 404 i, w SSR, kod odpowiedzi HTTP 404. */
  notFound(): void {
    this.title.setTitle(`Nie znaleziono strony | ${SHOP_NAME}`);
    this.meta.updateTag({ name: 'robots', content: 'noindex, follow' });
    this.setJsonLd(null);
    if (this.responseInit) {
      this.responseInit.status = 404;
    }
  }

  absolute(path: string): string {
    if (/^https?:\/\//.test(path)) {
      return path;
    }
    return `${this.document.location?.origin ?? ''}${path}`;
  }

  private setMeta(key: string, content: string | null, attribute: 'name' | 'property' = 'name'): void {
    if (content) {
      this.meta.updateTag({ [attribute]: key, content });
    } else {
      this.meta.removeTag(`${attribute}="${key}"`);
    }
  }

  private setCanonical(url: string): void {
    let link = this.document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) {
      link = this.document.createElement('link');
      link.rel = 'canonical';
      this.document.head.appendChild(link);
    }
    link.href = url;
  }

  private setJsonLd(data: object | null): void {
    this.document.head.querySelector('script[data-seo="json-ld"]')?.remove();
    if (!data) {
      return;
    }
    const script = this.document.createElement('script');
    script.setAttribute('type', 'application/ld+json');
    script.setAttribute('data-seo', 'json-ld');
    // `<` zamieniamy, żeby tekst z bazy nie mógł zamknąć znacznika <script>.
    script.textContent = JSON.stringify(data).replace(/</g, '\\u003c');
    this.document.head.appendChild(script);
  }
}
