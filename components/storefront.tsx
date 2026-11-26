'use client';

import { StoreFooter } from '@/components/store-footer';
import { StoreHeader } from '@/components/store-header';
import type { NavigationCategory } from '@/lib/store-navigation';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Headphones,
  MessageCircle,
  RotateCcw,
  ShoppingBag,
  Truck,
  X,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';

type StoreProduct = {
  name: string;
  sku: string;
  price: number;
  salePrice: number | null;
  image: string;
  tag: string;
  category: string;
  collection: string;
  stock: number;
  variants: { color: string; images: string[]; sizes: string[] }[];
};
type CartLine = {
  product: StoreProduct;
  quantity: number;
  color: string;
  size: string;
};
const cartItemKey = (item: CartLine) =>
  JSON.stringify([item.product.sku, item.color, item.size]);

export function Storefront({
  products,
  categories,
}: {
  products: StoreProduct[];
  categories: NavigationCategory[];
}) {
  const [cartItems, setCartItems] = useState<CartLine[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutMessage, setCheckoutMessage] = useState('');
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [placedOrder, setPlacedOrder] = useState('');
  const [deliveryArea, setDeliveryArea] = useState('');
  const deliveryCharges: Record<string, number> = {
    inside_dhaka: 70,
    outside_dhaka: 120,
  };

  const deliveryCharge = deliveryCharges[deliveryArea] ?? 0;
  const cartCount = cartItems.reduce((count, item) => count + item.quantity, 0);

  const subtotal = cartItems.reduce(
    (total, item) =>
      total + (item.product.salePrice ?? item.product.price) * item.quantity,
    0,
  );
  const cartTotal = subtotal + deliveryCharge;
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedCollection, setSelectedCollection] = useState('');
  const filteredProducts = useMemo(
    () =>
      products.filter(
        (item) =>
          item.name.toLowerCase().includes(query.toLowerCase()) &&
          (!selectedCategory ||
            item.category.toLowerCase() === selectedCategory.toLowerCase()) &&
          (!selectedCollection ||
            item.collection.toLowerCase() === selectedCollection.toLowerCase()),
      ),
    [query, selectedCategory, selectedCollection, products],
  );
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sku = params.get('addToBag');
    setQuery(params.get('search') || '');
    setSelectedCategory(params.get('category') || '');
    setSelectedCollection(params.get('collection') || '');
    if (!sku) return;
    const product = products.find((item) => item.sku === sku);
    if (product) {
      const quantity = Math.min(
        product.stock,
        Math.max(1, Number(params.get('quantity')) || 1),
      );
      const color =
        params.get('color') || product.variants[0]?.color || 'Original';
      const variant = product.variants.find((item) => item.color === color);
      const size = params.get('size') || variant?.sizes[0] || 'One size';
      if (
        !product.variants.length ||
        (variant && variant.sizes.includes(size))
      ) {
        const line: CartLine = {
          product,
          quantity,
          color: variant?.color || 'Original',
          size: variant?.sizes.includes(size) ? size : 'One size',
        };
        const key = cartItemKey(line);
        setCartItems((items) => {
          const existing = items.find((item) => cartItemKey(item) === key);
          return existing
            ? items.map((item) =>
                cartItemKey(item) === key
                  ? {
                      ...item,
                      quantity: Math.min(
                        product.stock,
                        item.quantity + quantity,
                      ),
                    }
                  : item,
              )
            : [...items, line];
        });
        setCartOpen(true);
      }
    }
    window.history.replaceState(null, '', '/');
  }, [products]);

  async function placeOrder(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCheckoutMessage('');
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          name: form.get('name'),
          email: form.get('email'),
          phone: form.get('phone'),
          address: form.get('address'),
          deliveryArea,
          items: cartItems.map(({ product, quantity, color, size }) => ({
            sku: product.sku,
            quantity,
            color,
            size,
          })),
        }),
      });
      const result = await response.json();
      if (!response.ok) {
        setCheckoutMessage(result.error || 'Could not place your order.');
        return;
      }
      setPlacedOrder(result.orderNumber);
      setCartItems([]);
      setCheckoutOpen(false);
    } catch {
      setCheckoutMessage('Could not place your order. Please try again.');
    }
  }

  return (
    <main className="storefront">
      <div className="announcement">
        <span>Hole country cash on delivery</span>
        <span className="announcement-dot">·</span>
        <a
          href="https://www.facebook.com/radofashion0"
          target="_blank"
          rel="noopener noreferrer"
        >
          Visit our pacebook page <ArrowUpRight aria-hidden="true" />
        </a>
      </div>
      <StoreHeader
        categories={categories}
        cartCount={cartCount}
        onCartClick={() => setCartOpen(true)}
        onSearchChange={setQuery}
        searchValue={query}
      />
      <section
        className="hero"
        id="top"
        aria-label="Rado Fashion collection featuring a male model in a stylish ivory shirt"
      >
        <div className="hero-image" aria-hidden="true" />
        {/* <span className="hero-wordmark" aria-hidden="true">
          R A--D O
        </span> */}
        {/* <Image
          className="hero-model"
          src="/images/rado-hero-model-cutout.png"
          alt="A fit male model wearing a stylish ivory shirt"
          fill
          priority
          sizes="(max-width: 700px) 75vw, 40vw"
        /> */}
        <div className="hero-content">
          <a className="button-dark" href="#new-arrivals">
            Shop Now <ArrowRight aria-hidden="true" />
          </a>
        </div>
      </section>
      <section className="editorial-strip" id="collections">
        <span>DESIGNED FOR THE WAY YOU LIVE</span>
        <span className="strip-rule" />
        <span>MODEST BY NATURE. MODERN BY DESIGN.</span>
        <span className="strip-rule" />
        <span>THOUGHTFULLY MADE, ALWAYS.</span>
      </section>
      <section className="collection-section" id="new-arrivals">
        <div className="section-heading">
          <div>
            <p className="eyebrow">THE LATEST EDIT</p>
            <h2>{selectedCollection || selectedCategory || 'New Arrivals'}</h2>
          </div>
          <a className="text-link" href="#all-products">
            View the collection <ArrowUpRight />
          </a>
        </div>
        <p className="section-intro">
          Our new arrivals are designed for the way you live, with comfort and
          confidence in every piece.
        </p>
        <div className="product-grid" id="all-products">
          {filteredProducts.map((product, index) => (
            <article className="product-card group" key={product.sku}>
              <Link
                className="product-card-link"
                href={`/products/${encodeURIComponent(product.sku)}`}
                aria-label={`View ${product.name} details`}
              >
                <div className="product-image-link">
                  <Image
                    src={
                      product.variants[0]?.images[0] ||
                      product.image ||
                      'https://hebbkx1anhila5yf.public.blob.vercel-storage.com/p2-bKXe7GzbqSg8pBeu9njoqWY6gogYTE.jpeg'
                    }
                    alt={product.name}
                    fill
                    sizes="(max-width: 640px) 48vw, (max-width: 1024px) 31vw, 22vw"
                    className="product-image"
                    priority={index < 2}
                  />
                  {product.tag && (
                    <span className="product-tag">{product.tag}</span>
                  )}
                </div>
                <div className="product-details">
                  <div>
                    <span className="product-name">{product.name}</span>
                    <span className="product-price-row">
                      {product.salePrice !== null &&
                        product.salePrice < product.price && (
                          <>
                            <span className="product-price product-price-original">
                              ৳
                              {product.price.toLocaleString('en-BD', {
                                minimumFractionDigits: 2,
                              })}
                            </span>
                            <span className="product-price product-price-sale">
                              ৳
                              {product.salePrice.toLocaleString('en-BD', {
                                minimumFractionDigits: 2,
                              })}
                            </span>
                          </>
                        )}
                      {(product.salePrice === null ||
                        product.salePrice >= product.price) && (
                        <span className="product-price">
                          ৳
                          {product.price.toLocaleString('en-BD', {
                            minimumFractionDigits: 2,
                          })}
                        </span>
                      )}
                    </span>
                  </div>
                </div>
              </Link>
            </article>
          ))}
        </div>
        {filteredProducts.length === 0 && (
          <p className="empty-search">
            {query
              ? `No pieces found for “${query}”. Try another search.`
              : 'Our next considered pieces are on their way.'}
          </p>
        )}
      </section>
      {cartOpen && (
        <div
          className="bag-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setCartOpen(false);
          }}
        >
          <section
            className="bag-drawer"
            id="shopping-bag"
            role="dialog"
            aria-modal="true"
            aria-labelledby="bag-title"
          >
            <header>
              <div>
                <p className="eyebrow">YOUR SELECTION</p>
                <h2 id="bag-title">
                  Shopping bag <span>({cartCount})</span>
                </h2>
              </div>
              <button
                type="button"
                className="bag-close"
                onClick={() => setCartOpen(false)}
                aria-label="Close shopping bag"
              >
                <X />
              </button>
            </header>
            {placedOrder ? (
              <div className="order-confirmation" role="status">
                <Check />
                <h3>Your order is on its way.</h3>
                <p>
                  Order number: <strong>{placedOrder}</strong>
                </p>
                <p>Payment is due by cash on delivery.</p>
                <Link className="text-link" href="/track-order">
                  Track this order <ArrowRight />
                </Link>
                <button
                  type="button"
                  className="cancel-button"
                  onClick={() => {
                    setPlacedOrder('');
                    setCartOpen(false);
                  }}
                >
                  Continue shopping
                </button>
              </div>
            ) : cartItems.length ? (
              <>
                <ul className="bag-list">
                  {cartItems.map(({ product, quantity, color, size }) => (
                    <li key={cartItemKey({ product, quantity, color, size })}>
                      <Image
                        src={
                          product.variants.find(
                            (variant) => variant.color === color,
                          )?.images[0] ||
                          product.image ||
                          'https://hebbkx1anhila5yf.public.blob.vercel-storage.com/p2-bKXe7GzbqSg8pBeu9njoqWY6gogYTE.jpeg'
                        }
                        alt=""
                        width={70}
                        height={88}
                      />
                      <div>
                        <strong>{product.name}</strong>
                        <span>
                          {color} · {size}
                        </span>
                        <span>Qty {quantity}</span>
                      </div>
                      <b>
                        ৳
                        {(
                          (product.salePrice ?? product.price) * quantity
                        ).toLocaleString('en-BD', { minimumFractionDigits: 2 })}
                      </b>
                      <button
                        type="button"
                        onClick={() =>
                          setCartItems((items) =>
                            items.filter(
                              (item) =>
                                cartItemKey(item) !==
                                cartItemKey({ product, quantity, color, size }),
                            ),
                          )
                        }
                        aria-label={`Remove ${product.name}, ${color}, size ${size}`}
                      >
                        <X />
                      </button>
                    </li>
                  ))}
                </ul>
                <div className="bag-total">
                  <span>Subtotal</span>
                  <strong>৳{subtotal.toLocaleString('en-BD')}</strong>
                </div>

                <div className="bag-total">
                  <span>Delivery Charge</span>
                  <strong>৳{deliveryCharge.toLocaleString('en-BD')}</strong>
                </div>

                <div className="bag-total">
                  <span>Total</span>
                  <strong>৳{cartTotal.toLocaleString('en-BD')}</strong>
                </div>
                {checkoutMessage && (
                  <p className="auth-error" role="alert">
                    {checkoutMessage}
                  </p>
                )}
                {checkoutOpen ? (
                  <form className="cod-checkout" onSubmit={placeOrder}>
                    <p className="eyebrow">CASH ON DELIVERY</p>
                    <label className="admin-field">
                      Full name
                      <input
                        name="name"
                        required
                        maxLength={120}
                        autoComplete="name"
                      />
                    </label>
                    <label className="admin-field">
                      Email address (optional)
                      <input
                        name="email"
                        type="email"
                        maxLength={254}
                        autoComplete="email"
                      />
                    </label>
                    <label className="admin-field">
                      Phone number
                      <input
                        name="phone"
                        type="tel"
                        required
                        maxLength={30}
                        autoComplete="tel"
                        placeholder="01XXXXXXXXX"
                      />
                    </label>
                    <label className="admin-field">
                      Delivery address
                      <textarea
                        name="address"
                        required
                        minLength={8}
                        maxLength={500}
                        autoComplete="street-address"
                        placeholder="House, road, area, district"
                      />
                    </label>
                    <label className="admin-field">
                      Select delivery area
                      <select
                        name="deliveryArea"
                        required
                        value={deliveryArea}
                        onChange={(event) =>
                          setDeliveryArea(event.target.value)
                        }
                      >
                        <option value="">Select an option</option>
                        <option value="inside_dhaka">Inside Dhaka</option>
                        <option value="outside_dhaka">Outside Dhaka</option>
                      </select>
                    </label>
                    <p className="checkout-unavailable">
                      Pay ৳
                      {cartTotal.toLocaleString('en-BD', {
                        minimumFractionDigits: 2,
                      })}{' '}
                      in cash when your order arrives.
                    </p>
                    <button type="submit" className="button-dark bag-checkout">
                      Place order
                    </button>
                    <button
                      type="button"
                      className="cancel-button"
                      onClick={() => {
                        setCheckoutOpen(false);
                        setCheckoutMessage('');
                      }}
                    >
                      Back to bag
                    </button>
                  </form>
                ) : (
                  <button
                    type="button"
                    className="button-dark bag-checkout"
                    onClick={() => setCheckoutOpen(true)}
                  >
                    Continue to delivery
                  </button>
                )}
              </>
            ) : (
              <div className="bag-empty">
                <ShoppingBag />
                <p>Your bag is waiting for something lovely.</p>
                <button
                  type="button"
                  className="button-dark"
                  onClick={() => {
                    setCartOpen(false);
                    document
                      .querySelector('#new-arrivals')
                      ?.scrollIntoView({ behavior: 'smooth' });
                  }}
                >
                  Explore the collection
                </button>
              </div>
            )}
          </section>
        </div>
      )}
      <section className="story-section">
        <div
          className="story-image"
          role="img"
          aria-label="A closer look at the signature plum tailoring"
        />
        <div className="story-copy">
          <p className="eyebrow">A LITTLE MORE CONSIDERATION</p>
          <h2>
            Wear what
            <br />
            feels like you.
          </h2>
          <p>
            We believe getting dressed should feel less like a decision and more
            like coming home. Thoughtful fabrics, ease in every silhouette, and
            details worth noticing.
          </p>
          <a className="text-link" href="#collections">
            Our point of view <ArrowUpRight />
          </a>
        </div>
      </section>
      <section className="service-row" aria-labelledby="service-row-title">
        <div className="service-intro">
          <p className="eyebrow">THE RADO PROMISE</p>
          <h2 id="service-row-title">A little more care, all the way.</h2>
        </div>
        <div className="service-benefits">
          <div className="service-benefit">
            <span className="service-icon">
              <Truck aria-hidden="true" />
            </span>
            <div>
              <strong>Considered delivery</strong>
              <p>Overall Country for you</p>
            </div>
          </div>
          <div className="service-benefit">
            <span className="service-icon">
              <MessageCircle aria-hidden="true" />
            </span>
            <div>
              <strong>Thoughtful shopping</strong>
              <p>Here for every question</p>
            </div>
          </div>
          <div className="service-benefit">
            <span className="service-icon">
              <RotateCcw aria-hidden="true" />
            </span>
            <div>
              <strong>Easy returns</strong>
              <p>30 days to decide</p>
            </div>
          </div>
          <div className="service-benefit">
            <span className="service-icon">
              <Headphones aria-hidden="true" />
            </span>
            <div>
              <strong>Here for you</strong>
              <p>Real people, real help</p>
            </div>
          </div>
        </div>
      </section>
      <StoreFooter categories={categories} />
    </main>
  );
}
