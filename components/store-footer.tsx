import Link from 'next/link'
import { Banknote } from 'lucide-react'
import type { NavigationCategory } from '@/lib/store-navigation'

export function StoreFooter({ categories }: { categories: NavigationCategory[] }) {
  return <footer className="store-footer" aria-label="Store footer">
    <div className="footer-content">
      <div className="footer-brand-block">
        <p className="footer-tagline">Considered pieces for everyday.</p>
        <div className="footer-cod">
          <Banknote aria-hidden="true" />
          <span><strong>Cash on delivery</strong><small>Pay when your order arrives</small></span>
        </div>
      </div>
      <nav className="footer-navigation" aria-label="Footer navigation">
        <section className="footer-nav-group" aria-labelledby="footer-explore-title">
          <h2 id="footer-explore-title">Explore</h2>
          <Link href="/">Home</Link>
          <Link href="/about">About us</Link>
          <Link href="/contact">Contact</Link>
          <Link href="/support">Support</Link>
        </section>
        <section className="footer-nav-group" aria-labelledby="footer-help-title">
          <h2 id="footer-help-title">Customer care</h2>
          <Link href="/track-order">Track your order</Link>
          <Link href="/shipping">Shipping &amp; delivery</Link>
        </section>
        <section className="footer-nav-group footer-categories" aria-labelledby="footer-categories-title">
          <h2 id="footer-categories-title">Shop by category</h2>
          <div className="footer-category-list">
            {categories.length ? categories.map((category) => (
              <Link key={category.name} href={`/?category=${encodeURIComponent(category.name)}#new-arrivals`}>{category.name}</Link>
            )) : <Link href="/#new-arrivals">New arrivals</Link>}
          </div>
        </section>
      </nav>
    </div>
    <div className="footer-signature">
      <svg className="footer-wave" viewBox="0 0 1440 190" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 72 C130 22 210 28 320 72 C435 118 502 135 630 96 C765 55 828 24 950 59 C1082 98 1150 119 1272 75 C1348 48 1395 48 1440 66 L1440 190 L0 190 Z" fill="#c8c8c8" />
        <path d="M0 112 C150 60 232 64 355 108 C476 152 548 168 675 131 C804 94 875 65 1001 98 C1126 131 1212 155 1328 113 C1370 98 1408 91 1440 94 L1440 190 L0 190 Z" fill="#dedede" />
      </svg>
      <Link className="footer-wordmark" href="/">RADO-FASHION</Link>
      <div className="footer-signature-meta">
        <span className="footer-copyright">© {new Date().getFullYear()} RADO-FASHION</span>
        <span className="footer-note">MADE FOR EVERYDAY</span>
      </div>
    </div>
  </footer>
}
