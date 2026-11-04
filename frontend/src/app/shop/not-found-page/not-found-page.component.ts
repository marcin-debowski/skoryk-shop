import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-not-found-page',
  imports: [RouterLink],
  template: `
    <section class="not-found">
      <span class="not-found__code">404</span>
      <h1>Nie znaleźliśmy tej strony</h1>
      <p>Strona mogła zostać przeniesiona albo produkt nie jest już dostępny.</p>
      <a routerLink="/" class="not-found__action">Strona główna</a>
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

    .not-found__action {
      display: flex;
      align-items: center;
      height: 48px;
      padding: 0 22px;
      border-radius: var(--radius-control);
      background: var(--color-accent);
      color: #ffffff;
      font-weight: 600;
    }
  `,
})
export class NotFoundPageComponent {}
