'use client';

import { addCartLine } from '@/lib/cart';
import type { ProductVariant } from '@/lib/product-types';
import { ArrowRight, Check, Minus, Plus, ShoppingBag, Truck } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';

type Product = {
  name: string;
  sku: string;
  collection: string;
  description: string;
  price: number;
  salePrice: number | null;
  stock: number;
  image: string;
  variants: ProductVariant[];
};

export function ProductExperience({ product }: { product: Product }) {
  const variants = product.variants.length
    ? product.variants
    : [
        {
          color: 'Original',
          images: product.image ? [product.image] : [],
          sizes: ['One size'],
        },
      ];
  const [selectedColor, setSelectedColor] = useState(variants[0].color);
  const [selectedSize, setSelectedSize] = useState(variants[0].sizes[0]);
  const [activeImage, setActiveImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const selectedVariant =
    variants.find((variant) => variant.color === selectedColor) ?? variants[0];
  const gallery = selectedVariant.images.length
    ? selectedVariant.images
    : product.image
      ? [product.image]
      : [];
  const primaryImage = gallery[Math.min(activeImage, gallery.length - 1)];

  function selectColor(color: string) {
    const nextVariant =
      variants.find((variant) => variant.color === color) ?? variants[0];
    setSelectedColor(nextVariant.color);
    setSelectedSize(nextVariant.sizes[0]);
    setActiveImage(0);
    setAdded(false);
  }

  function addToBag() {
    addCartLine({
      product,
      quantity,
      color: selectedColor,
      size: selectedSize,
    });
    setAdded(true);
  }

  return (
    <section className="product-detail-layout">
      <div className="product-detail-gallery">
        <div className="product-detail-photo">
          {primaryImage ? (
            <Image
              key={`${selectedColor}-${primaryImage}`}
              src={primaryImage}
              alt={`${product.name} in ${selectedColor}`}
              fill
              priority
              sizes="(max-width: 800px) 100vw, 58vw"
            />
          ) : (
            <div className="product-detail-placeholder">RADO-FASHION</div>
          )}
          <span className="detail-collection-tag">{product.collection}</span>
        </div>
        {gallery.length > 1 && (
          <div
            className="product-gallery-thumbnails"
            role="group"
            aria-label={`${selectedColor} product photos`}
          >
            {gallery.map((image, index) => (
              <button
                type="button"
                key={`${image}-${index}`}
                className={activeImage === index ? 'active' : ''}
                aria-label={`Show photo ${index + 1}`}
                aria-pressed={activeImage === index}
                onClick={() => setActiveImage(index)}
              >
                <Image src={image} alt="" fill sizes="72px" />
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="product-detail-copy">
        <p className="eyebrow">{product.sku}</p>
        <h1>{product.name}</h1>
        <p className="detail-price">
          {product.salePrice !== null && product.salePrice < product.price ? (
            <>
              <del>
                ৳
                {Number(product.price).toLocaleString('en-BD', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </del>{' '}
              <strong>
                ৳
                {Number(product.salePrice).toLocaleString('en-BD', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </strong>
            </>
          ) : (
            <>
              ৳
              {Number(product.price).toLocaleString('en-BD', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </>
          )}{' '}
          <span>BDT</span>
        </p>
        <p className="detail-description">
          {product.description ||
            'A considered everyday essential, thoughtfully made with ease and longevity in mind.'}
        </p>
        <div className="detail-divider" />
        <fieldset className="detail-option-group">
          <legend>
            Color <span>{selectedColor}</span>
          </legend>
          <div className="detail-option-list">
            {variants.map((variant) => (
              <button
                type="button"
                key={variant.color}
                className={`detail-option-chip ${selectedColor === variant.color ? 'selected' : ''}`}
                aria-pressed={selectedColor === variant.color}
                onClick={() => selectColor(variant.color)}
              >
                {variant.color}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset className="detail-option-group">
          <legend>
            Size <span>{selectedSize}</span>
          </legend>
          <div className="detail-option-list">
            {selectedVariant.sizes.map((size) => (
              <button
                type="button"
                key={size}
                className={`detail-option-chip size-chip ${selectedSize === size ? 'selected' : ''}`}
                aria-pressed={selectedSize === size}
                onClick={() => {
                  setSelectedSize(size);
                  setAdded(false);
                }}
              >
                {size}
              </button>
            ))}
          </div>
        </fieldset>
        <p className="detail-stock">
          {product.stock > 0
            ? 'In stock — ready to find its way to you'
            : 'Currently out of stock'}
        </p>
        <div className="product-purchase">
          <div className="quantity-control" aria-label="Quantity">
            <button
              type="button"
              aria-label="Decrease quantity"
              onClick={() => {
                setQuantity((value) => Math.max(1, value - 1));
                setAdded(false);
              }}
              disabled={quantity <= 1}
            >
              <Minus />
            </button>
            <output aria-live="polite">{quantity}</output>
            <button
              type="button"
              aria-label="Increase quantity"
              onClick={() => {
                setQuantity((value) => Math.min(product.stock, value + 1));
                setAdded(false);
              }}
              disabled={quantity >= product.stock}
            >
              <Plus />
            </button>
          </div>
          {product.stock > 0 ? (
            <button
              type="button"
              className="button-dark detail-add-button"
              onClick={addToBag}
            >
              <ShoppingBag /> Add to bag
            </button>
          ) : (
            <button className="button-dark detail-add-button" disabled>
              Out of stock
            </button>
          )}
        </div>
        {added && (
          <div className="detail-add-feedback" role="status">
            <Check aria-hidden="true" />
            <span>
              {quantity} {quantity === 1 ? 'piece' : 'pieces'} added to your
              bag.
            </span>
            <Link href="/?cart=open">View bag</Link>
          </div>
        )}
        <div className="detail-delivery">
          <Truck />
          <span>
            <strong>A little more considered.</strong>
            <small>
              Cash on delivery hole country · Easy returns within
              30 days.
            </small>
          </span>
        </div>
        <Link className="detail-continue-link" href="/#new-arrivals">
          Continue exploring <ArrowRight />
        </Link>
      </div>
    </section>
  );
}
