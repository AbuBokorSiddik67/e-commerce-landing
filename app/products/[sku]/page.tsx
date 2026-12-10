import Link from 'next/link'
import { notFound } from 'next/navigation'
import { StoreHeader } from '@/components/store-header'
import { ProductExperience } from '@/components/product-experience'
import { pool } from '@/lib/db'
import { getStoreNavigation } from '@/lib/store-navigation'
import { getActiveProductBySku } from '@/lib/store-products'

export const revalidate = 60

/**
 * Pre-render the current catalogue so product pages are served from the ISR
 * cache. New products are still rendered on demand and cached afterwards.
 */
export async function generateStaticParams() {
  const owner = process.env.STORE_ADMIN_EMAIL?.trim().toLowerCase()
  if (!owner) return []
  try {
    const result = await pool.query(
      'SELECT p.sku FROM store_products p JOIN "user" u ON u.id = p."userId" WHERE u.email = $1 AND p.status = $2 LIMIT 500',
      [owner, 'active'],
    )
    return result.rows.map((row: { sku: string }) => ({ sku: row.sku }))
  } catch {
    // A build without database access should still succeed; pages will be
    // generated on demand instead.
    return []
  }
}

export async function generateMetadata({ params }: { params: Promise<{ sku: string }> }) {
  const { sku } = await params
  const product = await getActiveProductBySku(sku)
  return {
    title: product ? `${product.name} — RADO-FASHION` : 'Product — RADO-FASHION',
    description:
      product?.description || 'Thoughtful modest fashion, made for everyday.',
  }
}

export default async function ProductPage({ params }: { params: Promise<{ sku: string }> }) {
  const { sku } = await params
  const [product, categories] = await Promise.all([
    getActiveProductBySku(sku),
    getStoreNavigation(),
  ])
  if (!product) notFound()

  return (
    <main className="product-detail-page">
      <StoreHeader categories={categories} />
      <nav className="product-breadcrumb" aria-label="Breadcrumb"><Link href="/">Home</Link><span>/</span><Link href="/#new-arrivals">{product.collection}</Link><span>/</span><span aria-current="page">{product.name}</span></nav>
      <ProductExperience product={{ name: product.name, sku: product.sku, category: product.category, collection: product.collection, description: product.description, price: Number(product.price), salePrice: product.salePrice === null ? null : Number(product.salePrice), stock: product.stock, piece: product.piece, comboPieces: product.comboPieces, comboDiscount: product.comboDiscount === null ? null : Number(product.comboDiscount), image: product.image ?? '', variants: product.variants ?? [] }} />
      <section className="product-detail-note"><p className="eyebrow">THE RADO-FASHION APPROACH</p><h2>Made to feel like you.</h2><p>Natural textures, thoughtful details, and ease in every silhouette. Pieces made to be worn, loved, and lived in.</p></section>
    </main>
  )
}
