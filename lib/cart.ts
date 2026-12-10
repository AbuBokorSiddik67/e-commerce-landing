import {
  normalizeComboDiscount,
  normalizeComboPieces,
  normalizePiece,
} from '@/lib/combo';

export type CartProduct = {
  name: string;
  sku: string;
  category: string;
  price: number;
  salePrice: number | null;
  image: string;
  stock: number;
  piece: number;
  comboPieces: number | null;
  comboDiscount: number | null;
  variants: { color: string; images: string[]; sizes: string[] }[];
};

export type CartLine = {
  product: CartProduct;
  quantity: number;
  color: string;
  size: string;
};

export const CART_STORAGE_KEY = 'rado-fashion-cart';
export const CART_UPDATED_EVENT = 'rado-fashion-cart-updated';
export const MAX_CART_QUANTITY = 20;

export const cartItemKey = (item: Pick<CartLine, 'product' | 'color' | 'size'>) =>
  JSON.stringify([item.product.sku, item.color, item.size]);

function maxQuantityFor(product: CartProduct) {
  const stock = Number.isFinite(product.stock) ? product.stock : 1;
  return Math.max(1, Math.min(MAX_CART_QUANTITY, stock));
}

function sanitizeLine(value: unknown): CartLine | null {
  if (!value || typeof value !== 'object') return null;
  const line = value as Partial<CartLine>;
  const product = line.product as Partial<CartProduct> | undefined;
  if (
    !product ||
    typeof product.name !== 'string' ||
    typeof product.sku !== 'string' ||
    typeof product.price !== 'number' ||
    !Number.isFinite(product.price)
  )
    return null;
  const quantity = Number(line.quantity);
  if (!Number.isFinite(quantity)) return null;
  const variants = Array.isArray(product.variants)
    ? product.variants
        .filter(
          (variant): variant is CartProduct['variants'][number] =>
            Boolean(
              variant &&
                typeof variant.color === 'string' &&
                Array.isArray(variant.images) &&
                Array.isArray(variant.sizes),
            ),
        )
        .map((variant) => ({
          color: variant.color,
          images: variant.images.filter(
            (image): image is string => typeof image === 'string',
          ),
          sizes: variant.sizes.filter(
            (size): size is string => typeof size === 'string',
          ),
        }))
    : [];
  const sanitized: CartLine = {
    product: {
      name: product.name,
      sku: product.sku,
      category:
        typeof product.category === 'string' ? product.category.trim() : '',
      price: product.price,
      salePrice:
        typeof product.salePrice === 'number' &&
        Number.isFinite(product.salePrice)
          ? product.salePrice
          : null,
      image: typeof product.image === 'string' ? product.image : '',
      stock:
        typeof product.stock === 'number' && Number.isFinite(product.stock)
          ? product.stock
          : 1,
      piece: normalizePiece(product.piece),
      comboPieces: normalizeComboPieces(product.comboPieces),
      comboDiscount: normalizeComboDiscount(product.comboDiscount),
      variants,
    },
    quantity: Math.max(1, Math.floor(quantity)),
    color: typeof line.color === 'string' && line.color ? line.color : 'Original',
    size: typeof line.size === 'string' && line.size ? line.size : 'One size',
  };
  sanitized.quantity = Math.min(
    sanitized.quantity,
    maxQuantityFor(sanitized.product),
  );
  return sanitized;
}

export function readCart(): CartLine[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    const lines: CartLine[] = [];
    for (const value of parsed) {
      const line = sanitizeLine(value);
      if (!line) continue;
      const key = cartItemKey(line);
      if (seen.has(key)) continue;
      seen.add(key);
      lines.push(line);
    }
    return lines;
  } catch {
    return [];
  }
}

export function writeCart(lines: CartLine[]) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(lines));
  } catch {
    // Storage can be unavailable (private mode, quota). The in-memory cart still works.
  }
}

export function addCartLine(line: CartLine): CartLine[] {
  const product = line.product;
  const maxQuantity = maxQuantityFor(product);
  const quantity = Math.max(1, Math.min(Math.floor(line.quantity) || 1, maxQuantity));
  const nextLine: CartLine = {
    ...line,
    quantity,
    color: line.color || 'Original',
    size: line.size || 'One size',
  };
  const key = cartItemKey(nextLine);
  const items = readCart();
  const existing = items.find((item) => cartItemKey(item) === key);
  const next = existing
    ? items.map((item) =>
        cartItemKey(item) === key
          ? {
              ...item,
              quantity: Math.min(maxQuantity, item.quantity + quantity),
            }
          : item,
      )
    : [...items, nextLine];
  writeCart(next);
  dispatchCartUpdated();
  return next;
}

export function getCartCount(lines: CartLine[]) {
  return lines.reduce((count, item) => count + item.quantity, 0);
}

export function dispatchCartUpdated() {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new Event(CART_UPDATED_EVENT));
}
