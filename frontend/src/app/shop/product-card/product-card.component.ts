import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { formatPrice } from '../../shared/format';
import { ShopProductCard } from '../catalog/shop-catalog.service';

@Component({
  selector: 'app-product-card',
  imports: [RouterLink],
  template: `
    @let product = this.product();
    <article class="card">
      <a [routerLink]="['/produkt', product.slug]" class="card__image" tabindex="-1" aria-hidden="true">
        @if (product.imageUrl) {
          <img [src]="product.imageUrl" alt="" loading="lazy" />
        }
        @if (product.isNew) {
          <span class="card__badge">Nowość</span>
        }
      </a>
      <div class="card__body">
        @if (product.categoryName) {
          <span class="card__category">{{ product.categoryName }}</span>
        }
        <a [routerLink]="['/produkt', product.slug]" class="card__name">{{ product.name }}</a>
        <div class="card__footer">
          <span class="card__price">{{ price(product.priceGross) }}</span>
          @if (!product.inStock) {
            <span class="card__stock">Brak w magazynie</span>
          }
        </div>
      </div>
    </article>
  `,
  styles: `
    .card {
      display: flex;
      flex-direction: column;
      height: 100%;
      overflow: hidden;
      border: 1px solid var(--color-border);
      border-radius: var(--radius-card);
      background: var(--color-surface);
    }

    .card__image {
      position: relative;
      display: block;
      aspect-ratio: 1 / 1;
      background: repeating-linear-gradient(135deg, #efece8 0 12px, #e9e5e0 12px 24px);

      img {
        width: 100%;
        height: 100%;
        object-fit: cover;
      }
    }

    .card__badge {
      position: absolute;
      top: 12px;
      left: 12px;
      padding: 4px 10px;
      border-radius: var(--radius-pill);
      background: var(--color-ink);
      color: #ffffff;
      font-size: 12px;
      font-weight: 600;
    }

    .card__body {
      display: flex;
      flex: 1;
      flex-direction: column;
      gap: 6px;
      padding: 16px;
    }

    .card__category {
      color: var(--color-muted);
      font-size: 12px;
      letter-spacing: 0.06em;
      text-transform: uppercase;
    }

    .card__name {
      font-weight: 600;
      line-height: 1.35;
    }

    .card__footer {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      margin-top: auto;
      padding-top: 10px;
    }

    .card__price {
      font-family: var(--font-heading);
      font-size: 20px;
      font-weight: 700;
    }

    .card__stock {
      color: var(--color-danger);
      font-size: 13px;
      font-weight: 600;
    }
  `,
})
export class ProductCardComponent {
  readonly product = input.required<ShopProductCard>();
  protected readonly price = formatPrice;
}
