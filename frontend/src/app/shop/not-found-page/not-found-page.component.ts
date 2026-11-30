import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { SeoService } from '../seo.service';

/**
 * Strona 404. Używana jako trasa `**` i wewnątrz stron, gdy produkt, kategoria albo strona nie istnieje.
 * W SSR ustawia kod odpowiedzi 404.
 */
@Component({
  selector: 'app-not-found-page',
  imports: [RouterLink],
  template: `
    <section class="not-found">
      <span class="not-found__code">404</span>
      <h1>Nie znaleźliśmy tej strony</h1>
      <p>Strona mogła zostać przeniesiona albo produkt nie jest już dostępny. Spróbuj wyszukać to, czego szukasz.</p>
      <form class="search" role="search" action="/szukaj" method="get">
        <label for="q404" class="visually-hidden">Szukaj produktów</label>
        <input id="q404" name="q" type="search" placeholder="Czego szukasz?" />
        <button type="submit">Szukaj</button>
      </form>
      <div class="not-found__actions">
        <a routerLink="/" class="button button--primary">Strona główna</a>
        <a routerLink="/kontakt" class="button button--outline">Kontakt</a>
      </div>
    </section>
  `,
  styles: `
    .not-found {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 18px;
      max-width: 640px;
      box-sizing: border-box;
      margin: 0 auto;
      padding: 80px 24px;
      text-align: center;
    }

    .not-found__code {
      color: var(--color-accent);
      font-family: var(--font-heading);
      font-size: 120px;
      font-weight: 700;
      line-height: 1;
    }

    h1 {
      margin: 0;
      font-family: var(--font-heading);
      font-size: 32px;
    }

    p {
      margin: 0;
      color: var(--color-muted);
      line-height: 1.6;
    }

    .search {
      display: flex;
      width: 100%;
      max-width: 440px;

      input {
        flex: 1;
        min-width: 0;
        height: 48px;
        box-sizing: border-box;
        padding: 0 16px;
        border: 1px solid var(--color-input-border);
        border-right: 0;
        border-radius: var(--radius-control) 0 0 var(--radius-control);
        font: inherit;
      }

      button {
        height: 48px;
        padding: 0 20px;
        border: 0;
        border-radius: 0 var(--radius-control) var(--radius-control) 0;
        background: var(--color-ink);
        color: #ffffff;
        font: inherit;
        font-weight: 600;
        cursor: pointer;
      }
    }

    .not-found__actions {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 10px;

      .button {
        height: 48px;
      }
    }
  `,
})
export class NotFoundPageComponent {
  constructor() {
    inject(SeoService).notFound();
  }
}
