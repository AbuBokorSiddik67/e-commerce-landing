'use client';

import type { NavigationCategory } from '@/lib/store-navigation';
import { ChevronDown, Menu, Search, ShoppingBag, Truck, X } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

function categoryUrl(category: string, collection?: string) {
  const params = new URLSearchParams({ category });
  if (collection) params.set('collection', collection);
  return `/?${params.toString()}#new-arrivals`;
}

function CategoryLinks({
  categories,
  onNavigate,
}: {
  categories: NavigationCategory[];
  onNavigate?: () => void;
}) {
  return (
    <div className="category-menu-list">
      {categories.length ? (
        categories.map((category) => (
          <section className="category-menu-group" key={category.name}>
            <a
              href={categoryUrl(category.name)}
              onClick={onNavigate}
              className="category-menu-title"
            >
              {category.name}
            </a>
            {category.collections.map((collection) => (
              <a
                href={categoryUrl(category.name, collection)}
                onClick={onNavigate}
                key={collection}
              >
                {collection}
              </a>
            ))}
          </section>
        ))
      ) : (
        <p className="category-menu-empty">New pieces are on their way.</p>
      )}
    </div>
  );
}

export function StoreHeader({
  categories,
  cartCount = 0,
  onCartClick,
  onSearchChange,
  searchValue = '',
}: {
  categories: NavigationCategory[];
  cartCount?: number;
  onCartClick?: () => void;
  onSearchChange?: (value: string) => void;
  searchValue?: string;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [localSearch, setLocalSearch] = useState(searchValue);

  return (
    <header className="store-header">
      <button
        className="header-action menu-trigger"
        type="button"
        onClick={() => setMenuOpen((open) => !open)}
        aria-expanded={menuOpen}
        aria-controls="store-mobile-menu"
        aria-label={menuOpen ? 'Close menu' : 'Open menu'}
      >
        {menuOpen ? <X /> : <Menu />}
        <span>Menu</span>
      </button>
      <button
        className="header-action search-trigger"
        type="button"
        onClick={() => setSearchOpen((open) => !open)}
        aria-expanded={searchOpen}
        aria-controls="store-search-panel"
      >
        <Search />
        <span>Search</span>
      </button>
      <Link className="brand" href="/" aria-label="RADO-FASHION home">
        RADO-FASHION
      </Link>
      <nav className="main-nav" aria-label="Main navigation">
        <details className="category-nav-item">
          <summary>
            Categories <ChevronDown aria-hidden="true" />
          </summary>
          <div className="category-dropdown" aria-label="Shop by category">
            <CategoryLinks categories={categories} />
          </div>
        </details>
        <Link href="/">Home</Link>
        <Link href="/about">About us</Link>
        <Link href="/contact">Contact</Link>
        <Link href="/support">Support</Link>
      </nav>
      <div className="header-tools">
        <Link
          className="header-action account-link"
          href="/track-order"
          aria-label="Track your order"
        >
          <Truck aria-hidden="true" />
          <span>Track</span>
        </Link>
        {onCartClick ? (
          <button
            type="button"
            onClick={onCartClick}
            className="cart-link"
            aria-label={`Open shopping bag, ${cartCount} items`}
          >
            <ShoppingBag />
            <span>Bag ({cartCount})</span>
          </button>
        ) : (
          <Link
            className="cart-link"
            href="/#all-products"
            aria-label="Shop the collection"
          >
            <ShoppingBag />
            <span>Shop</span>
          </Link>
        )}
      </div>
      {menuOpen && (
        <nav
          className="mobile-menu"
          id="store-mobile-menu"
          aria-label="Mobile navigation"
        >
          <details className="mobile-category-item">
            <summary>
              Categories <ChevronDown aria-hidden="true" />
            </summary>
            <CategoryLinks
              categories={categories}
              onNavigate={() => setMenuOpen(false)}
            />
          </details>
          <Link href="/" onClick={() => setMenuOpen(false)}>
            Home
          </Link>
          <Link href="/about" onClick={() => setMenuOpen(false)}>
            About us
          </Link>
          <Link href="/contact" onClick={() => setMenuOpen(false)}>
            Contact
          </Link>
          <Link href="/support" onClick={() => setMenuOpen(false)}>
            Support
          </Link>
          <Link href="/track-order" onClick={() => setMenuOpen(false)}>
            Track your order
          </Link>
        </nav>
      )}
      {searchOpen && (
        <form
          className="search-panel"
          id="store-search-panel"
          action="/"
          method="get"
          onSubmit={(event) => {
            if (!onSearchChange) return;
            event.preventDefault();
            document
              .querySelector('#new-arrivals')
              ?.scrollIntoView({ behavior: 'smooth' });
            setSearchOpen(false);
          }}
        >
          <Search aria-hidden="true" />
          <input
            autoFocus
            name="search"
            placeholder="Search the collection"
            aria-label="Search products"
            value={onSearchChange ? searchValue : localSearch}
            onChange={(event) =>
              onSearchChange
                ? onSearchChange(event.target.value)
                : setLocalSearch(event.target.value)
            }
          />
          <button
            type="button"
            onClick={() => {
              setSearchOpen(false);
              onSearchChange?.('');
              setLocalSearch('');
            }}
            aria-label="Close search"
          >
            <X />
          </button>
        </form>
      )}
    </header>
  );
}
