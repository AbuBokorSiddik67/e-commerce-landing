import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import './globals.css'
import GoogleTagManager from '../components/GoogleTagManager';

export const metadata: Metadata = {
  title: 'RADO-FASHION — Considered modestwear',
  description:
    'Thoughtful modest fashion for everyday living. Discover considered layers, natural textures, and modern silhouettes at RADO-FASHION.',
  applicationName: 'RADO-FASHION',
  robots: { index: true, follow: true },
  twitter: {
    card: 'summary_large_image',
    title: 'RADO-FASHION — Considered modestwear',
    description: 'Considered layers. Natural textures. Made to move with you.',
  },

  generator: 'Next.js',
  openGraph: {
    title: 'RADO-FASHION — Considered modestwear',
    description: 'Considered layers. Natural textures. Made to move with you.',
    type: 'website',
  },
  icons: {
    icon: [
      {
        url: '/favicon.jpg',
        media: '(prefers-color-scheme: light)',
      },
      {
        url: '/favicon.jpg',
        media: '(prefers-color-scheme: dark)',
      },
      {
        url: '/favicon.jpg',
        type: 'image/svg+xml',
      },
    ],
    apple: '/favicon.jpg',
  },
};

export const viewport: Viewport = {
  colorScheme: 'light dark',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: 'white' },
    { media: '(prefers-color-scheme: dark)', color: 'black' },
  ],
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <body className="antialiased">
        <GoogleTagManager />
        {children}
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
