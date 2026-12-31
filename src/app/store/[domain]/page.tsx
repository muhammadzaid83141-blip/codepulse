'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, ExternalLink, ShieldCheck } from 'lucide-react';
import { Suspense, useEffect, useMemo, useState } from 'react';
import { useApp } from '@/components/AppProvider';
import { CouponCard } from '@/components/CouponCard';
import { OFFICIAL_OFFER_URLS, PLATFORM_DIRECTORY } from '@/data/coupons';
import { normalizeDomain } from '@/lib/coupon-utils';
import type { StoreRecord } from '@/types/affiliate';

function StoreDetailContent() {
  const params = useParams<{ domain: string }>();
  const rawDomain = decodeURIComponent(params.domain ?? '');
  const domain = normalizeDomain(rawDomain);
  const { coupons, loading } = useApp();
  const [networkStore, setNetworkStore] = useState<StoreRecord | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/stores')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (cancelled || !data?.stores) return;
        const match = (data.stores as StoreRecord[]).find(
          (s) => normalizeDomain(s.website_url) === domain || s.slug === domain.split('.')[0],
        );
        if (match) setNetworkStore(match);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [domain]);

  const platformMeta = useMemo(
    () => PLATFORM_DIRECTORY.find((p) => p.domain === domain) ?? null,
    [domain],
  );

  const storeCoupons = useMemo(
    () =>
      coupons.filter((c) => {
        const cDom = normalizeDomain(c.domain);
        return (
          cDom === domain ||
          cDom.includes(domain) ||
          domain.includes(cDom) ||
          (platformMeta && c.platform.toLowerCase() === platformMeta.platform.toLowerCase())
        );
      }),
    [coupons, domain, platformMeta],
  );

  const storeName = networkStore?.name || platformMeta?.platform || storeCoupons[0]?.platform || domain;
  const initials = platformMeta?.brandInitials || storeName.slice(0, 2).toUpperCase();
  const color = platformMeta?.brandColor || '#10B981';
  const officialOfferUrl = networkStore?.website_url || OFFICIAL_OFFER_URLS[domain] || `https://${domain}`;
  const hasRealCashbackRate =
    typeof networkStore?.cashback_rate === 'number' && networkStore.cashback_rate > 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-secondary)] flex-wrap">
        <Link href="/" className="inline-flex items-center gap-1.5 hover:text-[var(--text-primary)]">
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Home
        </Link>
        <a
          href={officialOfferUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 font-medium text-emerald-600 dark:text-emerald-400 hover:underline"
        >
          Visit Official Store
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>

      {/* Store Header */}
      <section className="card-surface rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          <div
            className="w-14 h-14 rounded-2xl flex items-center justify-center text-white font-mono text-lg font-bold shadow-sm shrink-0"
            style={{ backgroundColor: color }}
          >
            {initials}
          </div>
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
                {storeName}
              </h1>
              {(networkStore?.category || platformMeta?.category) && (
                <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-[var(--surface-elevated)] text-[var(--text-secondary)] border border-[var(--surface-border)]">
                  {networkStore?.category || platformMeta?.category}
                </span>
              )}
            </div>
            <p className="text-xs text-[var(--text-muted)] font-mono truncate">{domain}</p>
          </div>
        </div>

        <div className="flex items-center gap-4 text-xs flex-wrap">
          <div className="px-3.5 py-2.5 rounded-xl bg-[var(--surface-elevated)] border border-[var(--surface-border)]">
            <div className="text-[10px] text-[var(--text-muted)]">Live Verified Offers</div>
            <div className="text-lg font-mono font-bold text-[var(--text-primary)] tabular-nums">
              {storeCoupons.length}
            </div>
          </div>

          {hasRealCashbackRate && (
            <div className="px-3.5 py-2.5 rounded-xl bg-sky-500/10 border border-sky-500/25">
              <div className="text-[10px] text-sky-700 dark:text-sky-300">Pending Cashback Rate</div>
              <div className="text-lg font-mono font-bold text-sky-700 dark:text-sky-300 tabular-nums">
                Up to {networkStore?.cashback_rate}%
              </div>
            </div>
          )}
        </div>
      </section>

      {hasRealCashbackRate && (
        <div className="rounded-xl p-3.5 bg-sky-500/8 border border-sky-500/25 text-xs text-sky-800 dark:text-sky-200 leading-relaxed">
          Cashback is never instant or guaranteed at checkout. It tracks as <strong>pending</strong> first and updates to <strong>confirmed</strong>, <strong>paid</strong>, or <strong>reversed</strong> after merchant validation.{' '}
          <Link href="/cashback-terms" className="underline">
            Read Cashback Terms
          </Link>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[1, 2].map((n) => (
            <div key={n} className="card-surface rounded-2xl p-5 h-48 animate-pulse" />
          ))}
        </div>
      ) : storeCoupons.length > 0 ? (
        <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {storeCoupons.map((coupon) => (
            <CouponCard key={coupon.id} coupon={coupon} />
          ))}
        </section>
      ) : (
        <section className="card-surface rounded-2xl p-8 sm:p-12 text-center space-y-4">
          <ShieldCheck className="w-8 h-8 text-emerald-500 mx-auto" />
          <div className="space-y-1.5">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              New verified offers coming soon for {storeName}
            </h2>
            <p className="text-xs text-[var(--text-secondary)] max-w-md mx-auto leading-relaxed">
              We never list unverified or expired codes. Live {storeName} offers will appear here once synced from our authorized affiliate network feed or manually verified with source, expiry, and terms.
            </p>
          </div>
          <div className="flex items-center justify-center gap-3 flex-wrap">
            <a
              href={officialOfferUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-500 text-zinc-950 hover:bg-emerald-400"
            >
              Visit {storeName}
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <Link
              href="/affiliate-disclosure"
              className="px-4 py-2 rounded-xl text-xs font-medium bg-[var(--surface-elevated)] border border-[var(--surface-border)] text-[var(--text-primary)]"
            >
              Affiliate Disclosure
            </Link>
          </div>
        </section>
      )}
    </div>
  );
}

export default function StoreDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="card-surface rounded-2xl p-8 text-sm text-[var(--text-secondary)]">
          Loading store offers...
        </div>
      }
    >
      <StoreDetailContent />
    </Suspense>
  );
}
