import type { Metadata } from 'next';
import { Newsreader, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import { SiteFooter } from '@/components/site-footer';
import { SiteNavbar } from '@/components/site-navbar';
import { BRAND_COPY, SITE_URL } from '@/lib/site-config';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
});

const newsreader = Newsreader({
  subsets: ['latin'],
  variable: '--font-serif',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'BookBridge — Where Every Book Finds Its Next Chapter',
    template: '%s | BookBridge',
  },
  description:
    'Discover pre-loved books, buy and sell used textbooks, request free donations, and exchange titles directly with fellow students and readers on BookBridge.',
  keywords: [
    'book exchange platform',
    'buy and sell used books',
    'student book marketplace',
    'discover books',
    'book community',
    'donate used textbooks',
    'BookBridge',
  ],
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: SITE_URL,
    siteName: BRAND_COPY.name,
    title: 'BookBridge — Where Every Book Finds Its Next Chapter',
    description:
      'Discover books, connect with fellow readers, and give every book another chapter with BookBridge.',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'BookBridge — Community Book Exchange, Sale, and Donation Platform',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'BookBridge — Where Every Book Finds Its Next Chapter',
    description:
      'Discover books, connect with fellow readers, and give every book another chapter with BookBridge.',
    images: ['/og-image.png'],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${plusJakarta.variable} ${newsreader.variable}`}>
      <body className="flex min-h-screen flex-col font-sans text-ink-900 antialiased">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-bridge-700 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg"
        >
          Skip to content
        </a>
        <SiteNavbar />
        <main id="main-content" className="flex-1">
          {children}
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}
