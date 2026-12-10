import { cache } from 'react'
import { and, eq } from 'drizzle-orm'
import { db, storeProducts, user } from '@/lib/db'

/**
 * Loads an active product for the configured store owner. Wrapped in React
 * `cache()` so `generateMetadata()` and the page component share a single
 * database query per request.
 */
export const getActiveProductBySku = cache(async (sku: string) => {
  const owner = process.env.STORE_ADMIN_EMAIL?.trim().toLowerCase()
  if (!owner) return null

  const [product] = await db
    .select({
      id: storeProducts.id,
      name: storeProducts.name,
      sku: storeProducts.sku,
      category: storeProducts.category,
      collection: storeProducts.collection,
      description: storeProducts.description,
      price: storeProducts.price,
      salePrice: storeProducts.salePrice,
      stock: storeProducts.stock,
      piece: storeProducts.piece,
      comboPieces: storeProducts.comboPieces,
      comboDiscount: storeProducts.comboDiscount,
      image: storeProducts.imageUrl,
      variants: storeProducts.variants,
    })
    .from(storeProducts)
    .innerJoin(user, eq(user.id, storeProducts.userId))
    .where(
      and(
        eq(storeProducts.sku, sku),
        eq(storeProducts.status, 'active'),
        eq(user.email, owner),
      ),
    )
    .limit(1)

  return product ?? null
})
