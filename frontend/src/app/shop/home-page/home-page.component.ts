import { Component } from '@angular/core';

@Component({
  selector: 'app-home-page',
  template: `
    <section class="hero">
      <h1>Wszystko, czego potrzebujesz, w jednym miejscu</h1>
      <p>[Krótki opis oferty sklepu i najważniejszej korzyści dla klienta.]</p>
    </section>
  `,
  styles: `
    .hero {
      max-width: 1280px;
      box-sizing: border-box;
      margin: 0 auto;
      padding: 56px 24px;
    }

    h1 {
      margin: 0 0 16px;
      font-family: var(--font-heading);
      font-size: clamp(32px, 6vw, 52px);
      line-height: 1.05;
    }

    p {
      margin: 0;
      color: var(--color-muted);
      font-size: 17px;
      line-height: 1.6;
    }
  `,
})
export class HomePageComponent {}
