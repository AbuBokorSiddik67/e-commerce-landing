'use client';

import { StoreFooter } from '@/components/store-footer';
import { StoreHeader } from '@/components/store-header';
import {
  addCartLine,
  CART_UPDATED_EVENT,
  type CartLine,
  cartItemKey,
  getCartCount,
  readCart,
  writeCart,
} from '@/lib/cart';
import {
  isShirtCategory,
  lineTotalsForPieces,
  piecesFor,
  piecesToComboForPieces,
  qualifiesForShirtBundle,
  roundMoney,
  SHIRT_BUNDLE_QUANTITY,
  shirtBundleDiscount,
} from '@/lib/combo';
import type { NavigationCategory } from '@/lib/store-navigation';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronLeft,
  Headphones,
  LoaderCircle,
  MessageCircle,
  Minus,
  Plus,
  RotateCcw,
  ShoppingBag,
  Truck,
  X,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';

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
  piece: number;
  comboPieces: number | null;
  comboDiscount: number | null;
  variants: { color: string; images: string[]; sizes: string[] }[];
};
const CHECKOUT_KEY_STORAGE = 'rado-fashion-checkout-key';

function sameName(a: string, b: string) {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

function isNewArrivals(name: string) {
  return sameName(name, 'New Arrivals');
}

function collectionSlug(name: string) {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'collection'
  );
}

function collectionSectionId(name: string) {
  return isNewArrivals(name) ? 'new-arrivals' : `collection-${collectionSlug(name)}`;
}

function ProductGrid({
  items,
  id,
  priorityFirst = false,
}: {
  items: StoreProduct[];
  id: string;
  priorityFirst?: boolean;
}) {
  return (
    <div className="product-grid" id={id}>
      {items.map((product, index) => (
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
                priority={priorityFirst && index < 2}
              />
              {product.tag && <span className="product-tag">{product.tag}</span>}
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
  );
}

function CollectionSection({
  name,
  eyebrow,
  intro,
  items,
  id,
  productsId,
  priorityFirst = false,
  emptyMessage = 'Our next considered pieces are on their way.',
}: {
  name: string;
  eyebrow: string;
  intro: string;
  items: StoreProduct[];
  id: string;
  productsId: string;
  priorityFirst?: boolean;
  emptyMessage?: string;
}) {
  return (
    <section className="collection-section" id={id}>
      <div className="section-heading">
        <div>
          <p className="eyebrow">{eyebrow}</p>
          <h2>{name}</h2>
        </div>
        <a className="text-link" href={`#${productsId}`}>
          View the collection <ArrowUpRight />
        </a>
      </div>
      <p className="section-intro">{intro}</p>
      <ProductGrid items={items} id={productsId} priorityFirst={priorityFirst} />
      {items.length === 0 && <p className="empty-search">{emptyMessage}</p>}
    </section>
  );
}


export function Storefront({
  products,
  categories,
  collections,
}: {
  products: StoreProduct[];
  categories: NavigationCategory[];
  collections: string[] | null;
}) {
  const [cartItems, setCartItems] = useState<CartLine[]>([]);
  const [cartLoaded, setCartLoaded] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutMessage, setCheckoutMessage] = useState('');
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [placedOrder, setPlacedOrder] = useState('');
  const [placedOrderTotal, setPlacedOrderTotal] = useState(0);
  const [placedOrderNote, setPlacedOrderNote] = useState('');
  const [deliveryArea, setDeliveryArea] = useState('');
  const [checkoutDraft, setCheckoutDraft] = useState({
    name: '',
    email: '',
    phone: '',
    address: '',
    note: '',
  });
  const handledUrlRef = useRef(false);
  const drawerRef = useRef<HTMLElement | null>(null);
  const submittingRef = useRef(false);
  const checkoutKeyRef = useRef('');
  const deliveryCharges: Record<string, number> = {
    inside_dhaka: 70,
    outside_dhaka: 120,
  };

  const deliveryCharge = deliveryCharges[deliveryArea] ?? 0;
  const cartCount = getCartCount(cartItems);

  // Combo offers are evaluated per product (SKU), so different colours or
  // sizes of the same product count towards the same piece threshold.
  const piecesBySku = new Map<string, number>();
  for (const item of cartItems) {
    piecesBySku.set(
      item.product.sku,
      (piecesBySku.get(item.product.sku) || 0) +
        piecesFor(item.product, item.quantity),
    );
  }
  const cartLineTotals = cartItems.map((item) =>
    lineTotalsForPieces(
      item.product,
      item.quantity,
      piecesBySku.get(item.product.sku) || 0,
    ),
  );
  const subtotal = roundMoney(
    cartLineTotals.reduce((total, line) => total + line.gross, 0),
  );
  const comboDiscountTotal = roundMoney(
    cartLineTotals.reduce((total, line) => total + line.discount, 0),
  );
  const shirtNetTotal = roundMoney(
    cartItems.reduce(
      (total, item, index) =>
        isShirtCategory(item.product.category)
          ? total + cartLineTotals[index].total
          : total,
      0,
    ),
  );
  const shirtBundleApplies = qualifiesForShirtBundle(cartItems);
  const shirtBundleSavings = shirtBundleDiscount(
    shirtNetTotal,
    shirtBundleApplies,
  );
  const discountTotal = roundMoney(comboDiscountTotal + shirtBundleSavings);
  const totalPieces = cartLineTotals.reduce(
    (total, line) => total + line.pieces,
    0,
  );
  const shirtUnits = cartItems.reduce(
    (total, item) =>
      isShirtCategory(item.product.category) ? total + item.quantity : total,
    0,
  );
  const hasShirtLine = cartItems.some((item) =>
    isShirtCategory(item.product.category),
  );
  const hasMultiPieceShirt = cartItems.some(
    (item) => isShirtCategory(item.product.category) && item.product.piece > 1,
  );
  const shirtsNeeded = Math.max(0, SHIRT_BUNDLE_QUANTITY - shirtUnits);
  const cartTotal = roundMoney(subtotal - discountTotal + deliveryCharge);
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
  const filtersActive = Boolean(
    query.trim() || selectedCategory || selectedCollection,
  );
  const collectionNames = useMemo(() => {
    if (collections !== null) return collections;
    const names: string[] = [];
    for (const product of products) {
      if (
        product.collection &&
        !names.some((name) => sameName(name, product.collection))
      ) {
        names.push(product.collection);
      }
    }
    return names.sort((a, b) => {
      if (isNewArrivals(a) !== isNewArrivals(b)) {
        return isNewArrivals(a) ? -1 : 1;
      }
      return a.localeCompare(b);
    });
  }, [collections, products]);
  const collectionSections = useMemo(() => {
    if (filtersActive) return [];
    return collectionNames
      .map((name) => ({
        name,
        items: products.filter((product) => sameName(product.collection, name)),
      }))
      .filter((section) => section.items.length > 0);
  }, [collectionNames, filtersActive, products]);
  const activeSectionName =
    selectedCollection || selectedCategory || 'Search results';
  const activeSectionId = selectedCollection
    ? collectionSectionId(selectedCollection)
    : 'new-arrivals';
  const firstSectionId = filtersActive
    ? activeSectionId
    : collectionSections.length
      ? collectionSectionId(collectionSections[0].name)
      : 'new-arrivals';
  useEffect(() => {
    setCartItems(readCart());
    setCartLoaded(true);
  }, []);

  useEffect(() => {
    if (!cartLoaded) return;
    writeCart(cartItems);
  }, [cartItems, cartLoaded]);

  useEffect(() => {
    const sync = () => setCartItems(readCart());
    window.addEventListener('storage', sync);
    window.addEventListener(CART_UPDATED_EVENT, sync);
    return () => {
      window.removeEventListener('storage', sync);
      window.removeEventListener(CART_UPDATED_EVENT, sync);
    };
  }, []);

  useEffect(() => {
    if (handledUrlRef.current) return;
    handledUrlRef.current = true;
    const params = new URLSearchParams(window.location.search);
    const sku = params.get('addToBag');
    setQuery(params.get('search') || '');
    setSelectedCategory(params.get('category') || '');
    setSelectedCollection(params.get('collection') || '');
    if (sku) {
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
          setCartItems(
            addCartLine({
              product,
              quantity,
              color: variant?.color || 'Original',
              size: variant?.sizes.includes(size) ? size : 'One size',
            }),
          );
          setCartOpen(true);
          resetCheckoutKey();
          // "Buy now" passes checkout=1 so the shopper lands directly on the
          // delivery step with this exact product already in the bag.
          if (params.get('checkout') === '1') {
            setCheckoutOpen(true);
            setCheckoutMessage('');
          }
        }
      }
    }
    if (params.get('cart') === 'open') setCartOpen(true);
    const cleanParams = new URLSearchParams(params);
    for (const key of [
      'addToBag',
      'quantity',
      'color',
      'size',
      'cart',
      'checkout',
    ])
      cleanParams.delete(key);
    const search = cleanParams.toString();
    window.history.replaceState(
      null,
      '',
      `${window.location.pathname}${search ? `?${search}` : ''}${window.location.hash}`,
    );
  }, [products]);

  useEffect(() => {
    if (!cartOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setCartOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [cartOpen]);

  useEffect(() => {
    if (!cartOpen) return;
    drawerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  }, [cartOpen, checkoutOpen, placedOrder]);

  function resetCheckoutKey() {
    checkoutKeyRef.current = '';
    try {
      window.sessionStorage.removeItem(CHECKOUT_KEY_STORAGE);
    } catch {
      // Ignore storage restrictions; the in-memory key is still cleared.
    }
  }

  function getCheckoutKey() {
    if (!checkoutKeyRef.current) {
      try {
        checkoutKeyRef.current =
          window.sessionStorage.getItem(CHECKOUT_KEY_STORAGE) || '';
      } catch {
        // Storage can be unavailable; fall back to an in-memory key.
      }
    }
    if (!checkoutKeyRef.current) {
      checkoutKeyRef.current =
        typeof crypto !== 'undefined' && 'randomUUID' in crypto
          ? crypto.randomUUID()
          : `checkout-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      try {
        window.sessionStorage.setItem(
          CHECKOUT_KEY_STORAGE,
          checkoutKeyRef.current,
        );
      } catch {
        // Storage can be unavailable; the key still protects this page session.
      }
    }
    return checkoutKeyRef.current;
  }

  function updateQuantity(key: string, nextQuantity: number) {
    resetCheckoutKey();
    setCartItems((items) =>
      items.map((item) => {
        if (cartItemKey(item) !== key) return item;
        const maximum = Math.min(
          20,
          Math.max(1, item.product.stock || 1),
        );
        return {
          ...item,
          quantity: Math.max(1, Math.min(nextQuantity, maximum)),
        };
      }),
    );
  }

  function removeLine(key: string) {
    resetCheckoutKey();
    setCartItems((items) =>
      items.filter((item) => cartItemKey(item) !== key),
    );
  }

  async function placeOrder(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submittingRef.current) return;
    submittingRef.current = true;
    setCheckoutMessage('');
    setSubmitting(true);
    const idempotencyKey = getCheckoutKey();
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
          note: form.get('note'),
          deliveryArea,
          idempotencyKey,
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
      setPlacedOrderTotal(Number(result.total) || cartTotal);
      setPlacedOrderNote(
        typeof form.get('note') === 'string'
          ? String(form.get('note')).trim()
          : '',
      );
      setCartItems([]);
      setCheckoutOpen(false);
      setCheckoutDraft({
        name: '',
        email: '',
        phone: '',
        address: '',
        note: '',
      });
      setDeliveryArea('');
      resetCheckoutKey();
    } catch {
      setCheckoutMessage('Could not place your order. Please try again.');
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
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
        <div className="hero-content">
          <a className="button-dark" href={`#${firstSectionId}`}>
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
      {filtersActive ? (
        <CollectionSection
          name={activeSectionName}
          eyebrow={
            selectedCollection
              ? 'THE COLLECTION'
              : selectedCategory
                ? 'SHOP BY CATEGORY'
                : 'SEARCH RESULTS'
          }
          intro={
            selectedCollection
              ? `Explore every piece in our ${selectedCollection} collection.`
              : selectedCategory
                ? `Browse our ${selectedCategory} pieces.`
                : `Showing results for “${query.trim()}”.`
          }
          items={filteredProducts}
          id={activeSectionId}
          productsId="all-products"
          priorityFirst
          emptyMessage={
            query
              ? `No pieces found for “${query}”. Try another search.`
              : 'No pieces found in this edit yet.'
          }
        />
      ) : collectionSections.length ? (
        collectionSections.map((section, index) => (
          <CollectionSection
            key={section.name}
            name={section.name}
            eyebrow={isNewArrivals(section.name) ? 'THE LATEST EDIT' : 'THE COLLECTION'}
            intro={
              isNewArrivals(section.name)
                ? 'Our new arrivals are designed for the way you live, with comfort and confidence in every piece.'
                : `Considered pieces from our ${section.name} collection, made for everyday living.`
            }
            items={section.items}
            id={collectionSectionId(section.name)}
            productsId={
              index === 0
                ? 'all-products'
                : `${collectionSectionId(section.name)}-products`
            }
            priorityFirst={index === 0}
          />
        ))
      ) : collections === null ? (
        <CollectionSection
          name="New Arrivals"
          eyebrow="THE LATEST EDIT"
          intro="New pieces are on their way."
          items={products}
          id="new-arrivals"
          productsId="all-products"
          priorityFirst
          emptyMessage="Our next considered pieces are on their way."
        />
      ) : (
        <CollectionSection
          name="New Arrivals"
          eyebrow="THE LATEST EDIT"
          intro="Our collections are being updated."
          items={[]}
          id="new-arrivals"
          productsId="all-products"
          emptyMessage="No collections are visible right now. Please check back soon."
        />
      )}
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
            ref={drawerRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="bag-title"
          >
            <header>
              <div>
                <p className="eyebrow">
                  {placedOrder
                    ? 'ORDER CONFIRMED'
                    : checkoutOpen
                      ? 'DELIVERY DETAILS'
                      : 'YOUR SELECTION'}
                </p>
                <h2 id="bag-title">
                  {placedOrder ? (
                    'Thank you'
                  ) : checkoutOpen ? (
                    'Delivery details'
                  ) : (
                    <>
                      Shopping bag <span>({cartCount})</span>
                    </>
                  )}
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
                <span className="confirmation-icon">
                  <Check />
                </span>
                <p className="eyebrow">ORDER CONFIRMED</p>
                <h3>Thank you — your order is placed.</h3>
                <p>
                  Order number: <strong>{placedOrder}</strong>
                </p>
                <div className="confirmation-summary">
                  <span>Pay on delivery</span>
                  <strong>
                    ৳
                    {placedOrderTotal.toLocaleString('en-BD', {
                      minimumFractionDigits: 2,
                    })}
                  </strong>
                </div>
                {placedOrderNote && (
                  <p className="confirmation-customer-note">
                    <span>YOUR NOTE</span>
                    {placedOrderNote}
                  </p>
                )}
                <p className="confirmation-note">
                  We will call you shortly to confirm your delivery details.
                  Please keep the exact amount ready for our delivery partner.
                </p>
                <Link className="button-dark confirmation-track" href="/track-order">
                  Track your order <ArrowRight />
                </Link>
                <button
                  type="button"
                  className="cancel-button"
                  onClick={() => {
                    setPlacedOrder('');
                    setPlacedOrderTotal(0);
                    setPlacedOrderNote('');
                    setCartOpen(false);
                  }}
                >
                  Continue shopping
                </button>
              </div>
            ) : cartItems.length ? (
              <>
                <ol className="checkout-steps" aria-label="Checkout progress">
                  <li className={checkoutOpen ? 'done' : 'active'}>
                    <span>{checkoutOpen ? <Check /> : '1'}</span>
                    Bag
                  </li>
                  <li className={checkoutOpen ? 'active' : ''}>
                    <span>2</span>
                    Delivery
                  </li>
                </ol>
                {!checkoutOpen && (
                  <>
                    <ul className="bag-list">
                      {cartItems.map((item, index) => {
                        const key = cartItemKey(item);
                        const maximum = Math.min(
                          20,
                          Math.max(1, item.product.stock || 1),
                        );
                        const totals = cartLineTotals[index];
                        const remainingForCombo = piecesToComboForPieces(
                          item.product,
                          piecesBySku.get(item.product.sku) || 0,
                        );
                        return (
                          <li key={key}>
                            <Image
                              src={
                                item.product.variants.find(
                                  (variant) => variant.color === item.color,
                                )?.images[0] ||
                                item.product.image ||
                                'https://hebbkx1anhila5yf.public.blob.vercel-storage.com/p2-bKXe7GzbqSg8pBeu9njoqWY6gogYTE.jpeg'
                              }
                              alt=""
                              width={70}
                              height={88}
                            />
                            <div>
                              <strong>{item.product.name}</strong>
                              <span>
                                {item.color} · {item.size}
                                {item.product.piece > 1
                                  ? ` · ${item.product.piece} pcs/pack`
                                  : ''}
                              </span>
                              <span className="bag-piece-count">
                                {totals.pieces}{' '}
                                {totals.pieces === 1 ? 'piece' : 'pieces'}
                              </span>
                              {totals.discountPercent > 0 ? (
                                <span className="bag-combo-saved">
                                  Combo {totals.discountPercent}% off · saved ৳
                                  {totals.discount.toLocaleString('en-BD', {
                                    minimumFractionDigits: 2,
                                  })}
                                </span>
                              ) : remainingForCombo > 0 ? (
                                <span className="bag-combo-hint">
                                  Add {remainingForCombo} more{' '}
                                  {remainingForCombo === 1
                                    ? 'piece'
                                    : 'pieces'}{' '}
                                  for {item.product.comboDiscount}% off
                                </span>
                              ) : null}
                              <div className="bag-quantity">
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateQuantity(key, item.quantity - 1)
                                  }
                                  disabled={item.quantity <= 1}
                                  aria-label={`Decrease quantity of ${item.product.name}`}
                                >
                                  <Minus />
                                </button>
                                <span aria-live="polite">{item.quantity}</span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateQuantity(key, item.quantity + 1)
                                  }
                                  disabled={item.quantity >= maximum}
                                  aria-label={`Increase quantity of ${item.product.name}`}
                                >
                                  <Plus />
                                </button>
                              </div>
                            </div>
                            <b>
                              ৳
                              {totals.total.toLocaleString('en-BD', {
                                minimumFractionDigits: 2,
                              })}
                            </b>
                            <button
                              type="button"
                              onClick={() => removeLine(key)}
                              aria-label={`Remove ${item.product.name}, ${item.color}, size ${item.size}`}
                            >
                              <X />
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                    <div className="bag-total">
                      <span>
                        Subtotal · {cartCount}{' '}
                        {cartCount === 1 ? 'pack' : 'packs'} · {totalPieces}{' '}
                        {totalPieces === 1 ? 'piece' : 'pieces'}
                      </span>
                      <strong>৳{subtotal.toLocaleString('en-BD')}</strong>
                    </div>
                    {comboDiscountTotal > 0 && (
                      <div className="bag-total bag-combo-total">
                        <span>Combo savings</span>
                        <strong>
                          −৳
                          {comboDiscountTotal.toLocaleString('en-BD', {
                            minimumFractionDigits: 2,
                          })}
                        </strong>
                      </div>
                    )}
                    {shirtBundleSavings > 0 && (
                      <div className="bag-total bag-combo-total">
                        <span>Shirt bundle · 3 single shirts</span>
                        <strong>
                          −৳
                          {shirtBundleSavings.toLocaleString('en-BD', {
                            minimumFractionDigits: 2,
                          })}
                        </strong>
                      </div>
                    )}
                    <div className="bag-total">
                      <span>Delivery</span>
                      <strong>
                        {deliveryArea
                          ? `৳${deliveryCharge.toLocaleString('en-BD')}`
                          : 'Selected at next step'}
                      </strong>
                    </div>
                    <div className="bag-total bag-grand-total">
                      <span>Total</span>
                      <strong>৳{cartTotal.toLocaleString('en-BD')}</strong>
                    </div>
                    {hasShirtLine && !shirtBundleApplies && (
                      <p className="bag-bundle-hint">
                        {hasMultiPieceShirt
                          ? 'Shirt bundle applies only to single-piece shirts.'
                          : shirtsNeeded > 0
                            ? `Add ${shirtsNeeded} more ${
                                shirtsNeeded === 1 ? 'shirt' : 'shirts'
                              } to get any 3 shirts for ৳1,250.`
                            : 'Shirt bundle applies to exactly 3 shirts.'}
                      </p>
                    )}
                    <button
                      type="button"
                      className="button-dark bag-checkout"
                      onClick={() => {
                        setCheckoutOpen(true);
                        setCheckoutMessage('');
                      }}
                    >
                      Continue to delivery <ArrowRight />
                    </button>
                    <p className="bag-secure">
                      <Truck aria-hidden="true" />
                      Cash on delivery available all over Bangladesh.
                    </p>
                  </>
                )}
                {checkoutMessage && (
                  <p className="auth-error" role="alert">
                    {checkoutMessage}
                  </p>
                )}
                {checkoutOpen && (
                  <form className="cod-checkout" onSubmit={placeOrder}>
                    <div className="checkout-heading">
                      <p className="eyebrow">STEP 2 · DELIVERY DETAILS</p>
                      <h3>Where should we send it?</h3>
                      <p>
                        We will call before delivery. Pay in cash when your
                        order arrives.
                      </p>
                    </div>
                    <div className="checkout-fields">
                      <label className="admin-field">
                        Full name
                        <input
                          name="name"
                          required
                          maxLength={120}
                          autoComplete="name"
                          value={checkoutDraft.name}
                          onChange={(event) =>
                            setCheckoutDraft((draft) => ({
                              ...draft,
                              name: event.target.value,
                            }))
                          }
                        />
                      </label>
                      <label className="admin-field">
                        Phone number
                        <input
                          name="phone"
                          type="tel"
                          required
                          minLength={7}
                          maxLength={30}
                          autoComplete="tel"
                          placeholder="01XXXXXXXXX"
                          value={checkoutDraft.phone}
                          onChange={(event) =>
                            setCheckoutDraft((draft) => ({
                              ...draft,
                              phone: event.target.value,
                            }))
                          }
                        />
                      </label>
                      <label className="admin-field">
                        Email address <small>(optional)</small>
                        <input
                          name="email"
                          type="email"
                          maxLength={254}
                          autoComplete="email"
                          value={checkoutDraft.email}
                          onChange={(event) =>
                            setCheckoutDraft((draft) => ({
                              ...draft,
                              email: event.target.value,
                            }))
                          }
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
                          value={checkoutDraft.address}
                          onChange={(event) =>
                            setCheckoutDraft((draft) => ({
                              ...draft,
                              address: event.target.value,
                            }))
                          }
                        />
                      </label>
                      <label className="admin-field">
                        Order note <small>(optional)</small>
                        <textarea
                          name="note"
                          maxLength={500}
                          placeholder="Anything we should know about this delivery?"
                          value={checkoutDraft.note}
                          onChange={(event) =>
                            setCheckoutDraft((draft) => ({
                              ...draft,
                              note: event.target.value,
                            }))
                          }
                        />
                      </label>
                    </div>
                    <fieldset className="delivery-options">
                      <legend>Delivery area</legend>
                      <label
                        className={
                          deliveryArea === 'inside_dhaka' ? 'selected' : ''
                        }
                      >
                        <input
                          type="radio"
                          name="deliveryArea"
                          value="inside_dhaka"
                          required
                          checked={deliveryArea === 'inside_dhaka'}
                          onChange={() => setDeliveryArea('inside_dhaka')}
                        />
                        <span>
                          <strong>Inside Dhaka</strong>
                          <small>Usually delivered in 1–2 days</small>
                        </span>
                        <b>৳70</b>
                      </label>
                      <label
                        className={
                          deliveryArea === 'outside_dhaka' ? 'selected' : ''
                        }
                      >
                        <input
                          type="radio"
                          name="deliveryArea"
                          value="outside_dhaka"
                          checked={deliveryArea === 'outside_dhaka'}
                          onChange={() => setDeliveryArea('outside_dhaka')}
                        />
                        <span>
                          <strong>Outside Dhaka</strong>
                          <small>Usually delivered in 2–4 days</small>
                        </span>
                        <b>৳120</b>
                      </label>
                    </fieldset>
                    <div className="checkout-summary">
                      <div>
                        <span>
                          Items · {cartCount}{' '}
                          {cartCount === 1 ? 'pack' : 'packs'} · {totalPieces}{' '}
                          {totalPieces === 1 ? 'piece' : 'pieces'}
                        </span>
                        <strong>৳{subtotal.toLocaleString('en-BD')}</strong>
                      </div>
                      {comboDiscountTotal > 0 && (
                        <div className="checkout-combo-row">
                          <span>Combo savings</span>
                          <strong>
                            −৳
                            {comboDiscountTotal.toLocaleString('en-BD', {
                              minimumFractionDigits: 2,
                            })}
                          </strong>
                        </div>
                      )}
                      {shirtBundleSavings > 0 && (
                        <div className="checkout-combo-row">
                          <span>Shirt bundle · 3 single shirts</span>
                          <strong>
                            −৳
                            {shirtBundleSavings.toLocaleString('en-BD', {
                              minimumFractionDigits: 2,
                            })}
                          </strong>
                        </div>
                      )}
                      <div>
                        <span>Delivery charge</span>
                        <strong>
                          {deliveryArea
                            ? `৳${deliveryCharge.toLocaleString('en-BD')}`
                            : 'Select an area'}
                        </strong>
                      </div>
                      <div className="checkout-grand-total">
                        <span>Total to pay on delivery</span>
                        <strong>
                          ৳
                          {cartTotal.toLocaleString('en-BD', {
                            minimumFractionDigits: 2,
                          })}
                        </strong>
                      </div>
                    </div>
                    <p className="checkout-note">
                      <Truck aria-hidden="true" />
                      Cash on delivery — no advance payment needed.
                    </p>
                    <button
                      type="submit"
                      className="button-dark bag-checkout"
                      disabled={submitting || !deliveryArea}
                    >
                      {submitting ? (
                        <>
                          <LoaderCircle className="spin" aria-hidden="true" />
                          Placing your order…
                        </>
                      ) : (
                        <>
                          Confirm order · ৳
                          {cartTotal.toLocaleString('en-BD')}
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      className="cancel-button checkout-back"
                      onClick={() => {
                        setCheckoutOpen(false);
                        setCheckoutMessage('');
                      }}
                    >
                      <ChevronLeft aria-hidden="true" />
                      Back to bag
                    </button>
                  </form>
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
                      .querySelector(`#${firstSectionId}`)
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
