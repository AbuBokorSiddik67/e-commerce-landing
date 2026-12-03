import Link from 'next/link'
import { Banknote } from 'lucide-react'
import type { NavigationCategory } from '@/lib/store-navigation'

function FacebookIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M24 12.073C24 5.446 18.627.073 12 .073S0 5.446 0 12.073c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073Z" />
    </svg>
  )
}

function InstagramIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 1.366.062 2.633.336 3.608 1.311.975.975 1.249 2.242 1.311 3.608.058 1.266.07 1.646.07 4.85s-.012 3.584-.07 4.85c-.062 1.366-.336 2.633-1.311 3.608-.975.975-2.242 1.249-3.608 1.311-1.266.058-1.646.07-4.85.07s-3.584-.012-4.85-.07c-1.366-.062-2.633-.336-3.608-1.311-.975-.975-1.249-2.242-1.311-3.608C2.175 15.584 2.163 15.204 2.163 12s.012-3.584.07-4.85c.062-1.366.336-2.633 1.311-3.608.975-.975 2.242-1.249 3.608-1.311C8.416 2.175 8.796 2.163 12 2.163ZM12 0C8.741 0 8.332.014 7.052.072 5.197.157 3.355.673 2.014 2.014.673 3.355.157 5.197.072 7.052.014 8.332 0 8.741 0 12s.014 3.668.072 4.948c.085 1.855.601 3.697 1.942 5.038 1.341 1.341 3.183 1.857 5.038 1.942C8.332 23.986 8.741 24 12 24s3.668-.014 4.948-.072c1.855-.085 3.697-.601 5.038-1.942 1.341-1.341 1.857-3.183 1.942-5.038.058-1.28.072-1.689.072-4.948s-.014-3.668-.072-4.948c-.085-1.855-.601-3.697-1.942-5.038C20.645.673 18.803.157 16.948.072 15.668.014 15.259 0 12 0Zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324ZM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8Zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881Z" />
    </svg>
  )
}

function YoutubeIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814ZM9.545 15.568V8.432L15.818 12l-6.273 3.568Z" />
    </svg>
  )
}

const socialLinks = [
  {
    label: 'Facebook',
    href: 'https://www.facebook.com/radofashion0',
    Icon: FacebookIcon,
  },
  {
    label: 'Instagram',
    href: 'https://www.instagram.com/radofashion0',
    Icon: InstagramIcon,
  },
  {
    label: 'YouTube',
    href: 'https://www.youtube.com/@radofashion0',
    Icon: YoutubeIcon,
  },
]

export function StoreFooter({ categories }: { categories: NavigationCategory[] }) {
  return <footer className="store-footer" aria-label="Store footer">
    <div className="footer-content">
      <div className="footer-brand-block">
        <p className="footer-tagline">Considered pieces for everyday.</p>
        <div className="footer-cod">
          <Banknote aria-hidden="true" />
          <span><strong>Cash on delivery</strong><small>Pay when your order arrives</small></span>
        </div>
        <div className="footer-social" aria-label="Follow RADO-FASHION">
          {socialLinks.map(({ label, href, Icon }) => (
            <a
              key={label}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`RADO-FASHION on ${label}`}
            >
              <Icon aria-hidden="true" />
            </a>
          ))}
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
