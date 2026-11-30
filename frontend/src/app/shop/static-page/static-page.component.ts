import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink, RouterLinkActive } from '@angular/router';
import { catchError, map, of, switchMap } from 'rxjs';

import { PageLink, ShopCatalogService, ShopPage } from '../catalog/shop-catalog.service';
import { MarkdownPipe } from '../markdown.pipe';
import { NotFoundPageComponent } from '../not-found-page/not-found-page.component';
import { SeoService } from '../seo.service';

/** Regulamin, polityka prywatności, kontakt i inne strony z tabeli `Pages`. */
@Component({
  selector: 'app-static-page',
  imports: [DatePipe, MarkdownPipe, NotFoundPageComponent, RouterLink, RouterLinkActive],
  template: `
    @if (notFound()) {
      <app-not-found-page />
    } @else {
      <div class="page">
        <nav aria-label="Informacje" class="side">
          <span class="side__title">Informacje</span>
          @for (link of links(); track link.slug) {
            <a [routerLink]="['/', link.slug]" routerLinkActive="active" ariaCurrentWhenActive="page">{{ link.title }}</a>
          }
        </nav>
        <article class="content">
          @if (page(); as page) {
            <header>
              <h1>{{ page.title }}</h1>
              <span class="muted small">Ostatnia aktualizacja: {{ page.updatedAt | date: 'd.MM.yyyy' }}</span>
            </header>
            <div class="prose" [innerHTML]="page.content | markdown"></div>
          } @else {
            <p class="muted">Wczytywanie…</p>
          }
        </article>
      </div>
    }
  `,
  styles: `
    .page {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-start;
      gap: 32px;
      max-width: 1280px;
      box-sizing: border-box;
      margin: 0 auto;
      padding: 32px 24px 64px;
    }

    .side {
      display: flex;
      flex: 1 1 220px;
      flex-direction: column;
      gap: 4px;
      max-width: 280px;
      padding: 12px;
      border: 1px solid var(--color-border);
      border-radius: var(--radius-card);
      background: var(--color-surface);

      a {
        display: flex;
        align-items: center;
        min-height: var(--tap-size);
        padding: 0 12px;
        border-radius: var(--radius-control);
      }

      .active {
        background: var(--color-accent-softer);
        color: var(--color-accent);
        font-weight: 600;
      }
    }

    @media (max-width: 600px) {
      .side {
        max-width: none;
      }
    }

    .side__title {
      padding: 8px 12px 12px;
      font-weight: 600;
    }

    .content {
      display: flex;
      flex: 999 1 560px;
      flex-direction: column;
      gap: 24px;
      min-width: 0;
      box-sizing: border-box;
      padding: clamp(24px, 4vw, 40px);
      border: 1px solid var(--color-border);
      border-radius: var(--radius-card);
      background: var(--color-surface);
      line-height: 1.7;

      header {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }

      h1 {
        margin: 0;
        font-family: var(--font-heading);
        font-size: clamp(28px, 4vw, 36px);
        line-height: 1.15;
      }
    }

    .small {
      font-size: 13px;
    }
  `,
})
export class StaticPageComponent {
  private readonly catalog = inject(ShopCatalogService);
  private readonly seo = inject(SeoService);

  protected readonly links = signal<PageLink[]>([]);
  protected readonly page = signal<ShopPage | null>(null);
  protected readonly notFound = signal(false);

  constructor() {
    this.catalog.getPages().subscribe({ next: (links) => this.links.set(links), error: () => {} });

    inject(ActivatedRoute)
      .data.pipe(
        map((data) => data['pageSlug'] as string),
        switchMap((slug) => this.catalog.getPage(slug).pipe(catchError(() => of(null)))),
        takeUntilDestroyed(),
      )
      .subscribe((page) => {
        this.page.set(page);
        this.notFound.set(!page);
        if (page) {
          this.seo.set({ title: `${page.title} | SKORYK`, path: `/${page.slug}` });
        } else {
          this.seo.notFound();
        }
      });
  }
}
