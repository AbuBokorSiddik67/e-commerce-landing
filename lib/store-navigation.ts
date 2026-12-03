import { pool } from '@/lib/db'

export type NavigationCategory = { name: string; collections: string[] }

export async function getStoreNavigation(): Promise<NavigationCategory[]> {
  const owner = process.env.STORE_ADMIN_EMAIL?.trim().toLowerCase()
  if (!owner) return []

  const result = await pool.query(
    `SELECT p.category, p.collection, t.is_visible AS collection_visible
     FROM store_products p
     JOIN "user" u ON u.id = p."userId"
     LEFT JOIN store_taxonomies t
       ON t.user_id = p."userId"
      AND t.kind = 'Collection'
      AND lower(t.name) = lower(p.collection)
     WHERE u.email = $1 AND p.status = $2
     ORDER BY p.category, p.collection`,
    [owner, 'active'],
  )

  const groups = new Map<string, Set<string>>()
  for (const row of result.rows as {
    category: string
    collection: string
    collection_visible: boolean | null
  }[]) {
    const category = String(row.category || '').trim()
    const collection = String(row.collection || '').trim()
    if (!category) continue
    const collections = groups.get(category) ?? new Set<string>()
    if (collection && row.collection_visible !== false) collections.add(collection)
    groups.set(category, collections)
  }

  return [...groups].map(([name, collections]) => ({ name, collections: [...collections] }))
}
