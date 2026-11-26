import { OrderTracking } from '@/components/order-tracking'
import { StoreHeader } from '@/components/store-header'
import { getStoreNavigation } from '@/lib/store-navigation'

export const metadata = { title: 'Track your order — RADO-FASHION', description: 'Check the latest status of your RADO-FASHION order.' }

export default async function TrackOrderPage() {
  const categories = await getStoreNavigation()
  return (
    <div className="storefront">
      <div className="announcement">
        <span>Hole country cash on delivery</span>
      </div>
      <StoreHeader categories={categories} />
      <OrderTracking />
    </div>
  );
}
