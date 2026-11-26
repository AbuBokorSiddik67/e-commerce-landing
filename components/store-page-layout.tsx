import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { getStoreNavigation } from '@/lib/store-navigation'
import { StoreHeader } from '@/components/store-header'
import { StoreFooter } from '@/components/store-footer'

export async function StorePageLayout({ children }: { children: React.ReactNode }) {
  const categories = await getStoreNavigation()
  return (
    <div className="storefront">
      <div className="announcement">
        <span>Hole country cash on delivery</span>
        <span className="announcement-dot">·</span>
        <Link href="https://www.facebook.com/radofashion0" target="_blank" rel="noopener noreferrer">
          Visit our facebook page <ArrowUpRight aria-hidden="true" />
        </Link>
      </div>
      <StoreHeader categories={categories} />
      {children}
      <StoreFooter categories={categories} />
    </div>
  );
}
