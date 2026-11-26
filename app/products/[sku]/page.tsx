import Link from 'next/link'
import { notFound } from 'next/navigation'
import { and, eq } from 'drizzle-orm'
import { StoreHeader } from '@/components/store-header'
import { ProductExperience } from '@/components/product-experience'
import { getStoreNavigation } from '@/lib/store-navigation'
import { db, pool, storeProducts, user } from '@/lib/db'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: { params: Promise<{ sku: string }> }) {
  const { sku } = await params
  const owner = process.env.STORE_ADMIN_EMAIL?.trim().toLowerCase()
  const product = owner ? await db.select({ name: storeProducts.name, description: storeProducts.description }).from(storeProducts).innerJoin(user, eq(user.id, storeProducts.userId)).where(and(eq(storeProducts.sku, sku), eq(storeProducts.status, 'active'), eq(user.email, owner))).limit(1) : []
  return { title: product[0] ? `${product[0].name} — RADO-FASHION` : 'Product — RADO-FASHION', description: product[0]?.description || 'Thoughtful modest fashion, made for everyday.' }
}

export default async function ProductPage({ params }: { params: Promise<{ sku: string }> }) {
  const { sku } = await params
  const owner = process.env.STORE_ADMIN_EMAIL?.trim().toLowerCase()
  if (!owner) notFound()
  await pool.query('ALTER TABLE store_products ADD COLUMN IF NOT EXISTS sale_price numeric(10, 2)')
  const [product] = await db.select({ id: storeProducts.id, name: storeProducts.name, sku: storeProducts.sku, collection: storeProducts.collection, description: storeProducts.description, price: storeProducts.price, salePrice: storeProducts.salePrice, stock: storeProducts.stock, image: storeProducts.imageUrl, variants: storeProducts.variants }).from(storeProducts).innerJoin(user, eq(user.id, storeProducts.userId)).where(and(eq(storeProducts.sku, sku), eq(storeProducts.status, 'active'), eq(user.email, owner))).limit(1)
  if (!product) notFound()
  const categories = await getStoreNavigation()
  return (
    <main className="product-detail-page">
      <StoreHeader categories={categories} />
      <nav className="product-breadcrumb" aria-label="Breadcrumb"><Link href="/">Home</Link><span>/</span><Link href="/#new-arrivals">{product.collection}</Link><span>/</span><span aria-current="page">{product.name}</span></nav>
      <ProductExperience product={{ name: product.name, sku: product.sku, collection: product.collection, description: product.description, price: Number(product.price), salePrice: product.salePrice === null ? null : Number(product.salePrice), stock: product.stock, image: product.image ?? '', variants: product.variants ?? [] }} />
      <section className="product-detail-note"><p className="eyebrow">THE RADO-FASHION APPROACH</p><h2>Made to feel like you.</h2><p>Natural textures, thoughtful details, and ease in every silhouette. Pieces made to be worn, loved, and lived in.</p></section>
    </main>
  )
}
