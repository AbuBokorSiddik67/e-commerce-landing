import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { getStoreNavigation } from '@/lib/store-navigation'
import { StoreHeader } from '@/components/store-header'
import { StoreFooter } from '@/components/store-footer'

export async function StorePageLayout({ children }: { children: React.ReactNode }) {
  const categories = await getStoreNavigation()
  return <div className="storefront">
    <div className="announcement"><span>Complimentary shipping on orders over ৳150</span><span className="announcement-dot">·</span><Link href="/#new-arrivals">Meet the new season <ArrowUpRight aria-hidden="true" /></Link></div>
    <StoreHeader categories={categories} />
    {children}
    <StoreFooter categories={categories} />
  </div>
}
