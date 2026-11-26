'use client';

import { Minus, Plus, ShoppingBag } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

type PurchaseProduct = { sku: string; stock: number };

export function ProductPurchase({ product }: { product: PurchaseProduct }) {
  const [quantity, setQuantity] = useState(1);
  return (
    <div className="product-purchase">
      <div className="quantity-control" aria-label="Quantity">
        <button
          type="button"
          aria-label="Decrease quantity"
          onClick={() => setQuantity((value) => Math.max(1, value - 1))}
          disabled={quantity <= 1}
        >
          <Minus />
        </button>
        <output aria-live="polite">{quantity}</output>
        <button
          type="button"
          aria-label="Increase quantity"
          onClick={() =>
            setQuantity((value) => Math.min(product.stock, value + 1))
          }
          disabled={quantity >= product.stock}
        >
          <Plus />
        </button>
      </div>
      {product.stock > 0 ? (
        <Link
          className="button-dark detail-add-button"
          href={`/?addToBag=${encodeURIComponent(product.sku)}&quantity=${quantity}`}
        >
          <ShoppingBag /> Add to bag
        </Link>
      ) : (
        <button className="button-dark detail-add-button" disabled>
          Out of stock
        </button>
      )}
    </div>
  );
}
