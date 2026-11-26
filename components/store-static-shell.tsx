import Link from 'next/link'
import { StoreFooter } from '@/components/store-footer'

/**
 * A database-free version of the storefront chrome.
 *
 * Used by the error and not-found pages so they can still render when the
 * database (or any other server dependency) is unavailable.
 */
export function StoreStaticShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="storefront">
      <div className="announcement">
        <span>Hole country cash on delivery</span>
      </div>
      <header className="store-header store-static-header">
        <Link className="brand" href="/" aria-label="RADO-FASHION home">
          RADO-FASHION
        </Link>
        <nav className="main-nav" aria-label="Main navigation">
          <Link href="/">Home</Link>
          <Link href="/about">About us</Link>
          <Link href="/contact">Contact</Link>
          <Link href="/support">Support</Link>
        </nav>
      </header>
      {children}
      <StoreFooter categories={[]} />
    </div>
  );
}
