'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { Suspense, useMemo } from 'react';
import { useApp } from '@/components/AppProvider';
import { CouponCard } from '@/components/CouponCard';
import { CATEGORIES, PLATFORM_DIRECTORY } from '@/data/coupons';
import { categoryToSlug, slugToCategory } from '@/lib/coupon-utils';

function CategoryContent() {
  const params = useParams<{ slug: string }>();
  const slug = String(params.slug ?? '');
  const categoryName = slugToCategory(slug) ?? slug;
  const { coupons, loading } = useApp();

  const matchingCoupons = useMemo(
    () => coupons.filter((c) => c.category.toLowerCase() === categoryName.toLowerCase()),
    [coupons, categoryName],
  );

  const categoryStores = useMemo(
    () => PLATFORM_DIRECTORY.filter((s) => s.category.toLowerCase() === categoryName.toLowerCase()),
    [categoryName],
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
        <Link href="/" className="inline-flex items-center gap-1.5 hover:text-[var(--text-primary)]">
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Home
        </Link>
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          {CATEGORIES.filter((c) => c !== 'All').map((cat) => (
            <Link
              key={cat}
              href={`/category/${categoryToSlug(cat)}`}
              className={`shrink-0 px-2.5 py-1 rounded-lg border text-[11px] ${
                cat.toLowerCase() === categoryName.toLowerCase()
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300 font-semibold'
                  : 'border-[var(--surface-border)] hover:text-[var(--text-primary)]'
              }`}
            >
              {cat}
            </Link>
          ))}
        </div>
      </div>

      <section className="card-surface rounded-2xl p-5 sm:p-6 space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
          {categoryName} Coupons &amp; Cashback
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Verified offers in {categoryName}. Every offer shows terms, expiry date, last verified date, and affiliate disclosure.
        </p>
      </section>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[1, 2].map((n) => (
            <div key={n} className="card-surface rounded-2xl p-5 h-48 animate-pulse" />
          ))}
        </div>
      ) : matchingCoupons.length > 0 ? (
        <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {matchingCoupons.map((coupon) => (
            <CouponCard key={coupon.id} coupon={coupon} />
          ))}
        </section>
      ) : (
        <section className="card-surface rounded-2xl p-10 text-center space-y-3">
          <ShieldCheck className="w-7 h-7 text-emerald-500 mx-auto" />
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            New verified offers coming soon
          </h2>
          <p className="text-xs text-[var(--text-secondary)] max-w-md mx-auto">
            No live verified {categoryName} offers are synced right now. We never display fake or copied codes.
          </p>
        </section>
      )}

      {categoryStores.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            {categoryName} Stores
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {categoryStores.map((store) => (
              <Link
                key={store.domain}
                href={`/store/${encodeURIComponent(store.domain)}`}
                className="card-surface rounded-xl p-3 flex items-center gap-2.5 hover:border-emerald-500/45 transition-colors min-w-0"
              >
                <span
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-white font-mono text-[10px] font-bold shrink-0"
                  style={{ backgroundColor: store.brandColor }}
                >
                  {store.brandInitials}
                </span>
                <span className="text-xs font-medium text-[var(--text-primary)] truncate">
                  {store.platform}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default function CategoryPage() {
  return (
    <Suspense
      fallback={
        <div className="card-surface rounded-2xl p-8 text-sm text-[var(--text-secondary)]">
          Loading category...
        </div>
      }
    >
      <CategoryContent />
    </Suspense>
  );
}
