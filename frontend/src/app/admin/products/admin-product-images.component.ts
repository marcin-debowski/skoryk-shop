import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, input, model, signal } from '@angular/core';
import { concatMap, finalize, from, Observable } from 'rxjs';

import { AdminProductsService, ProductImage } from './admin-products.service';

/** Zdjęcia produktu: dodawanie, usuwanie i kolejność. Pierwsze zdjęcie jest główne. */
@Component({
  selector: 'app-admin-product-images',
  templateUrl: './admin-product-images.component.html',
  styleUrl: './admin-product-images.component.scss',
})
export class AdminProductImagesComponent {
  private readonly productsService = inject(AdminProductsService);

  readonly productId = input.required<string>();
  readonly images = model.required<ProductImage[]>();

  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);

  protected upload(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = [...(input.files ?? [])];
    input.value = '';
    if (files.length === 0) {
      return;
    }

    // Wysyłamy po jednym pliku, żeby duże zdjęcia nie przekroczyły limitu jednego żądania.
    this.run(from(files).pipe(concatMap((file) => this.productsService.uploadImage(this.productId(), file))));
  }

  protected remove(image: ProductImage): void {
    this.run(this.productsService.deleteImage(this.productId(), image.id));
  }

  protected move(index: number, offset: number): void {
    const ids = this.images().map((image) => image.id);
    const target = index + offset;
    [ids[index], ids[target]] = [ids[target], ids[index]];
    this.run(this.productsService.reorderImages(this.productId(), ids));
  }

  protected makeMain(index: number): void {
    const ids = this.images().map((image) => image.id);
    const [main] = ids.splice(index, 1);
    this.run(this.productsService.reorderImages(this.productId(), [main, ...ids]));
  }

  private run(request: Observable<ProductImage[]>): void {
    this.busy.set(true);
    this.error.set(null);
    request.pipe(finalize(() => this.busy.set(false))).subscribe({
      next: (images) => this.images.set(images),
      error: (error: HttpErrorResponse) =>
        this.error.set(error.error?.errors?.files?.[0] ?? 'Nie udało się zapisać zmian w zdjęciach.'),
    });
  }
}
