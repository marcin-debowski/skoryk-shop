import { Pipe, PipeTransform } from '@angular/core';
import { marked } from 'marked';

/**
 * Zamienia Markdown (opisy produktów, strony informacyjne) na HTML.
 * Wynik trafia do `[innerHTML]`, a Angular sam usuwa z niego niebezpieczne elementy (np. `<script>`).
 */
@Pipe({ name: 'markdown' })
export class MarkdownPipe implements PipeTransform {
  transform(value: string | null | undefined): string {
    return value ? (marked.parse(value, { async: false, gfm: true, breaks: true }) as string) : '';
  }
}
