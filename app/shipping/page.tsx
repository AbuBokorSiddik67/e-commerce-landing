import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight, ArrowUpRight, PackageCheck, ReceiptText, Truck } from 'lucide-react'
import { StorePageLayout } from '@/components/store-page-layout'

export const metadata: Metadata = {
  title: 'Shipping & delivery — RADO-FASHION',
  description: 'Learn about delivery charges, complimentary shipping, and tracking your RADO-FASHION order.',
}

const deliverySteps = [
  {
    number: '01',
    icon: ReceiptText,
    title: 'Place your order',
    description: 'Your delivery charge, if applicable, is shown at checkout before you confirm your order.',
  },
  {
    number: '02',
    icon: PackageCheck,
    title: 'We prepare your pieces',
    description: 'We’ll share updates as your order moves through its journey to you.',
  },
  {
    number: '03',
    icon: Truck,
    title: 'Follow your delivery',
    description: 'Use your order number and checkout email to see the latest status on our tracking page.',
  },
]

export default function ShippingPage() {
  return (
    <StorePageLayout>
      <main className="info-page shipping-page">
        <p className="eyebrow">A NOTE ON DELIVERY</p>
        <h1>Good things,<br />on their way.</h1>
        <p className="info-lead">Every RADO-FASHION order is prepared with care. Here’s what to expect from checkout to your doorstep.</p>

        <section className="shipping-offer" aria-label="Complimentary shipping offer">
          <div className="shipping-offer-mark" aria-hidden="true"><Truck /></div>
          <div>
            <p className="eyebrow">A LITTLE EXTRA CARE</p>
            <h2>Shipping is on us.</h2>
            <p>Enjoy complimentary shipping on orders over ৳150. Any delivery charge for other orders is shown clearly at checkout.</p>
          </div>
        </section>

        <section className="shipping-steps" aria-labelledby="shipping-steps-title">
          <div className="shipping-section-heading">
            <p className="eyebrow">SIMPLE, THOUGHTFUL, CLEAR</p>
            <h2 id="shipping-steps-title">From us to you.</h2>
          </div>
          <ol>
            {deliverySteps.map(({ number, icon: Icon, title, description }) => (
              <li key={number}>
                <span className="shipping-step-number">{number}</span>
                <span className="shipping-step-icon" aria-hidden="true"><Icon /></span>
                <div>
                  <h3>{title}</h3>
                  <p>{description}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <div className="shipping-help">
          <div>
            <p className="eyebrow">NEED A HAND?</p>
            <h2>We’re happy to help.</h2>
            <p>For a question about your delivery, get in touch with our team and include your order number.</p>
          </div>
          <div className="shipping-actions">
            <Link className="button-dark" href="/track-order">Track an order <ArrowRight /></Link>
            <Link className="shipping-contact-link" href="/contact">Contact us <ArrowUpRight /></Link>
          </div>
        </div>
      </main>
    </StorePageLayout>
  )
}
