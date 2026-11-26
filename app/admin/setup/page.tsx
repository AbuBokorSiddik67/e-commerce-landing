import { redirect } from 'next/navigation'
import { pool } from '@/lib/db'
import { AdminSetup } from '@/components/admin-setup'

export const dynamic = 'force-dynamic'

export default async function AdminSetupPage() {
  const result = await pool.query('SELECT 1 FROM "user" LIMIT 1')
  if (result.rowCount) redirect('/admin/sign-in')
  return <AdminSetup />
}
