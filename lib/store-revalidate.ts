import { revalidatePath } from 'next/cache'

/**
 * Refreshes the cached storefront and all product detail pages after a
 * catalogue or stock change.
 */
export function revalidateStorefront() {
  revalidatePath('/')
  revalidatePath('/products/[sku]', 'page')
}
