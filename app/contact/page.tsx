import { StorePageLayout } from '@/components/store-page-layout';
import { ArrowUpRight, Mail } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Contact us — RADO-FASHION',
  description:
    'Get in touch with the RADO-FASHION team. We are happy to help with your order or any questions.',
};

export default function ContactPage() {
  return (
    <StorePageLayout>
      <main className="info-page contact-page">
        <p className="eyebrow">WE ARE HERE FOR YOU</p>
        <h1>Let&apos;s talk.</h1>
        <p className="info-lead">
          A question about a piece, an order, or just want to say hello? We
          would love to hear from you.
        </p>
        <section className="contact-card">
          <span className="contact-icon">
            <Mail aria-hidden="true" />
          </span>
          <div>
            <p className="eyebrow">CONTACT OUR TEAM</p>
            <h2>We read every note.</h2>
            <a className="text-link" href="mailto:riajulalam092@gmail.com">
              riajulalam092@gmail.com <ArrowUpRight aria-hidden="true" />
            </a>
            <p> </p>
            <a
              className="text-link"
              href="https://wa.me/01322-067090"
            >
              01322-067090
              <ArrowUpRight aria-hidden="true" />
            </a>
            <p>We usually reply within one business day.</p>
          </div>
        </section>
        <p className="contact-support-note">
          Looking for an order update?{' '}
          <Link href="/track-order">Track your order</Link> or visit our{' '}
          <Link href="/support">Support page</Link>.
        </p>
      </main>
    </StorePageLayout>
  );
}
