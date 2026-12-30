import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import { Suspense } from 'react';
import { AppProvider } from '@/components/AppProvider';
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
      </head>
      <body className="min-h-full flex flex-col">
        <AppProvider initialCoupons={[]}>
          <Suspense fallback={<div className="h-16 border-b border-[var(--surface-border)] glass-panel" />}>
            <Navbar />
          </Suspense>
          <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
            {children}
          </main>
          <footer className="border-t border-[var(--surface-border)] py-5 mt-12">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
              <div className="flex items-center gap-2">
                <span className="inline-block w-2 h-2 rounded-full bg-emerald-500" />
                <span>
                  <strong className="text-[var(--text-primary)] font-medium">CodePulse</strong> — Verified Coupons & Bank Offer Engine
                </span>
              </div>
              <div className="flex items-center gap-4">
                <span>Live success-rate tracking</span>
                <span>Browser Extension compatible</span>
              </div>
            </div>
          </footer>
          <SubmitModal />
          <ServiceWorkerRegistrar />
        </AppProvider>
      </body>
    </html>
  );
}
