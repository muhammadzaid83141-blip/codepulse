import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import { Suspense } from 'react';
import { AppProvider } from '@/components/AppProvider';
import { DealChatbot } from '@/components/DealChatbot';
import { Navbar } from '@/components/Navbar';
import { ServiceWorkerRegistrar } from '@/components/ServiceWorkerRegistrar';
import { SubmitModal } from '@/components/SubmitModal';
import './globals.css';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  metadataBase: new URL('https://codepulse-deals.cloud.run'),
  title: 'CodePulse — Verified Coupons, Bank Offers & Smart Stacking',
  description:
    'Live success-rate coupon hub with payment-first wallet matching, Smart URL Analyzer, and Chrome Extension for Indian & global platforms.',
  openGraph: {
    title: 'CodePulse — Verified Coupons & Smart Stacking',
    description:
      'Live success-rate scores, payment-first wallet filtering, and stackable bank/UPI offers across 16+ platforms.',
    url: 'https://codepulse-deals.cloud.run',
    siteName: 'CodePulse',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'CodePulse Coupon Hub' }],
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'CodePulse — Verified Coupons & Smart Stacking',
    description:
      'Live success-rate scores, payment-first wallet filtering, and stackable bank/UPI offers.',
    images: ['/og-image.png'],
  },
  icons: {
    icon: '/icons/icon-192.png',
    apple: '/icons/apple-touch-icon.png',
  },
};

const themeInitScript = `
  try {
    const saved = localStorage.getItem('codepulse_theme');
    if (saved === 'light') {
      document.documentElement.classList.remove('dark');
    } else {
      document.documentElement.classList.add('dark');
    }
  } catch (e) {
    document.documentElement.classList.add('dark');
  }
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} dark h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'WebSite',
              name: 'CodePulse',
              url: 'https://codepulse-deals.cloud.run',
              description:
                'Verified Indian coupon & tracked cashback platform powered by authorized affiliate networks.',
            }),
          }}
        />
      </head>
      <body className="min-h-full flex flex-col overflow-x-hidden">
        <AppProvider initialCoupons={[]}>
          <Suspense fallback={<div className="h-16 border-b border-[var(--surface-border)] glass-panel" />}>
            <Navbar />
          </Suspense>
          <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
            {children}
          </main>
          <footer className="border-t border-[var(--surface-border)] py-6 mt-12">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-[var(--text-muted)]">
              <div className="flex items-center gap-2 text-center sm:text-left">
                <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                <span>
                  <strong className="text-[var(--text-primary)] font-medium">CodePulse</strong> — Verified Coupons &amp; Tracked Cashback
                </span>
              </div>
              <nav aria-label="Legal navigation" className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
                <a href="/affiliate-disclosure" className="hover:text-[var(--text-primary)] underline-offset-2 hover:underline">
                  Affiliate Disclosure
                </a>
                <a href="/cashback-terms" className="hover:text-[var(--text-primary)] underline-offset-2 hover:underline">
                  Cashback Terms
                </a>
                <a href="/privacy" className="hover:text-[var(--text-primary)] underline-offset-2 hover:underline">
                  Privacy Policy
                </a>
                <a href="/terms" className="hover:text-[var(--text-primary)] underline-offset-2 hover:underline">
                  Terms
                </a>
                <a href="/contact" className="hover:text-[var(--text-primary)] underline-offset-2 hover:underline">
                  Contact / Grievance
                </a>
              </nav>
            </div>
          </footer>
          <SubmitModal />
          <DealChatbot />
          <ServiceWorkerRegistrar />
        </AppProvider>
      </body>
    </html>
  );
}
