'use client';

import Link from 'next/link';
import { ArrowRight, Bookmark, Trash2 } from 'lucide-react';
import { useMemo } from 'react';
import { useApp } from '@/components/AppProvider';
import { CouponCard } from '@/components/CouponCard';

export default function SavedPage() {
  const { coupons, savedIds, toggleSaved } = useApp();

  const savedCoupons = useMemo(
    () =>
      savedIds
        .map((id) => coupons.find((c) => c.id === id))
        .filter((c): c is NonNullable<typeof c> => Boolean(c)),
    [coupons, savedIds],
  );

  const clearAll = () => {
    for (const id of [...savedIds]) {
      toggleSaved(id);
    }
  };

  return (
    <div className="space-y-6">
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--text-primary)] flex items-center gap-2.5">
            <Bookmark className="w-6 h-6 text-emerald-500" />
            Saved Codes
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Your bookmarked promo codes and bank offers, synced locally in your browser for quick checkout access.
          </p>
        </div>

        {savedCoupons.length > 0 && (
          <button
            type="button"
            onClick={clearAll}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium card-surface text-rose-600 dark:text-rose-400 hover:border-rose-500/40 cursor-pointer shrink-0"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear All ({savedCoupons.length})
          </button>
        )}
      </section>

      {savedCoupons.length > 0 ? (
        <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {savedCoupons.map((coupon) => (
            <CouponCard key={coupon.id} coupon={coupon} />
          ))}
        </section>
      ) : (
        <section className="card-surface rounded-2xl p-10 text-center space-y-4">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              No saved codes yet
            </h2>
            <p className="text-xs text-[var(--text-secondary)] max-w-md mx-auto">
              Tap the bookmark icon on any coupon card to keep your favorite checkout codes ready here.
            </p>
          </div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-500 text-zinc-950 hover:bg-emerald-400"
          >
            Browse Verified Codes
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </section>
      )}
    </div>
  );
}
