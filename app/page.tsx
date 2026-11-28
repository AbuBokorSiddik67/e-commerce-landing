import { Storefront } from '@/components/storefront';
import { pool } from '@/lib/db';
import type { ProductVariant } from '@/lib/product-types';
import { getStoreNavigation } from '@/lib/store-navigation';

// Cache the storefront for a short window and revalidate on demand when the
// admin changes products or stock. This keeps repeat visits fast without
// serving stale data for long.
export const revalidate = 60;

type StorefrontProduct = {
  name: string;
  sku: string;
  price: number;
  salePrice: number | null;
  image: string;
  tag: string;
  category: string;
  collection: string;
  stock: number;
  variants: ProductVariant[];
};

export default async function HomePage() {
  const owner = process.env.STORE_ADMIN_EMAIL?.trim().toLowerCase();
  let products: StorefrontProduct[] = [];
  let categories: Awaited<ReturnType<typeof getStoreNavigation>> = [];

  try {
    const [result, navigation] = await Promise.all([
      owner
        ? pool.query(
            'SELECT p.name, p.sku, p.price, p.sale_price, p.image_url, p.stock, p.category, p.collection, p.variants FROM store_products p JOIN "user" u ON u.id = p."userId" WHERE u.email = $1 AND p.status = $2 ORDER BY p.created_at DESC LIMIT 24',
            [owner, 'active'],
          )
        : Promise.resolve({ rows: [] as Record<string, unknown>[] }),
      getStoreNavigation(),
    ]);

    categories = navigation;
    products = result.rows.map((row) => ({
      name: row.name,
      sku: row.sku,
      price: Number(row.price),
      salePrice:
        row.sale_price === null || row.sale_price === undefined
          ? null
          : Number(row.sale_price),
      image: row.image_url || '',
      tag: Number(row.stock) < 5 ? 'LOW STOCK' : '',
      category: row.category,
      collection: row.collection,
      stock: Number(row.stock),
      variants: Array.isArray(row.variants) ? row.variants : [],
    }));
  } catch (error) {
    // A database hiccup should not make the whole storefront fail to render.
    console.error('[home] Could not load storefront data:', error);
  }

  return <Storefront products={products} categories={categories} />;
}
