import type { ProductVariant } from '@/lib/product-types'

export type AdminProduct = {
  id: string
  name: string
  sku: string
  category: string
  collection: string
  description: string
  price: number
  salePrice: number | null
  stock: number
  piece: number
  comboPieces: number | null
  comboDiscount: number | null
  status: string
  image: string
  variants: ProductVariant[]
}

export type AdminOrder = {
  id: string
  customer: string
  date: string
  total: string
  status: string
}

export type AdminSettings = {
  storeName: string
  storeUrl: string
  contactEmail: string
  currency: string
  seoTitle: string
  seoDescription: string
  analyticsId: string
}
