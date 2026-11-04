import { Component, input } from '@angular/core';

/** Tymczasowa zawartość sekcji panelu, które powstaną w kolejnych etapach. */
@Component({
  selector: 'app-admin-placeholder',
  template: `
    <h1>{{ heading() }}</h1>
    <p>Ta sekcja powstanie w kolejnym etapie.</p>
  `,
  styles: `
    h1 {
      margin: 0 0 8px;
      font-family: var(--font-heading);
      font-size: 30px;
    }

    p {
      margin: 0;
      color: var(--color-muted);
    }
  `,
})
export class AdminPlaceholderComponent {
  readonly heading = input.required<string>();
}
