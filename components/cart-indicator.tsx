'use client';

import { CART_UPDATED_EVENT, getCartCount, readCart } from '@/lib/cart';
import { ShoppingBag } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';

export function CartIndicator() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const sync = () => setCount(getCartCount(readCart()));
    sync();
    window.addEventListener(CART_UPDATED_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(CART_UPDATED_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  return (
    <Link
      className="cart-link"
      href="/?cart=open"
      aria-label={`Open shopping bag, ${count} item${count === 1 ? '' : 's'}`}
    >
      <ShoppingBag />
      <span>Bag ({count})</span>
    </Link>
  );
}
