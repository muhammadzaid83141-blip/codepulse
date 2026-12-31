'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  CreditCard,
  ExternalLink,
  Layers,
  ShieldCheck,
  TrendingDown,
} from 'lucide-react';
import { Suspense, useMemo, useState } from 'react';
import { useApp } from '@/components/AppProvider';
import { CouponCard } from '@/components/CouponCard';
import { OFFICIAL_OFFER_URLS, PLATFORM_DIRECTORY } from '@/data/coupons';
import {
  computeBestStack,
  formatINR,
  getProductScope,
  isNoBankRequired,
  isNoMinPurchase,
  normalizeDomain,
} from '@/lib/coupon-utils';

type StoreFilter = 'all' | 'all_products' | 'specific_product' | 'no_min' | 'no_bank';

function StoreDetailContent() {
  const params = useParams<{ domain: string }>();
  const rawDomain = decodeURIComponent(params.domain ?? '');
  const domain = normalizeDomain(rawDomain);

  const { coupons, wallet } = useApp();
  const [cartValue, setCartValue] = useState('2500');
  const [onlyMyWallet, setOnlyMyWallet] = useState(true);
  const [storeFilter, setStoreFilter] = useState<StoreFilter>('all');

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

  const visibleCoupons = useMemo(() => {
    if (storeFilter === 'all_products') {
      return storeCoupons.filter((c) => getProductScope(c) === 'all_products');
    }
    if (storeFilter === 'specific_product') {
      return storeCoupons.filter((c) => getProductScope(c) === 'specific_product');
    }
    if (storeFilter === 'no_min') {
      return storeCoupons.filter((c) => isNoMinPurchase(c));
    }
    if (storeFilter === 'no_bank') {
      return storeCoupons.filter((c) => isNoBankRequired(c));
    }
    return storeCoupons;
  }, [storeCoupons, storeFilter]);

  const numericCart = useMemo(() => {
    const val = Number(cartValue.replace(/[^0-9.]/g, ''));
    return Number.isFinite(val) && val > 0 ? val : 0;
  }, [cartValue]);

  const bestStack = useMemo(
    () =>
      computeBestStack(
        storeCoupons,
        numericCart,
        wallet,
        onlyMyWallet,
        domain,
        platformMeta?.platform ?? storeCoupons[0]?.platform ?? domain,
      ),
    [storeCoupons, numericCart, wallet, onlyMyWallet, domain, platformMeta],
  );

  const avgSuccess = useMemo(() => {
    const rated = storeCoupons.filter((c) => c.successRate !== null);
    if (rated.length === 0) return null;
    return Math.round(rated.reduce((sum, c) => sum + (c.successRate ?? 0), 0) / rated.length);
  }, [storeCoupons]);

  const storeName = platformMeta?.platform ?? storeCoupons[0]?.platform ?? domain;
  const initials = platformMeta?.brandInitials ?? storeCoupons[0]?.brandInitials ?? domain.slice(0, 2).toUpperCase();
  const color = platformMeta?.brandColor ?? storeCoupons[0]?.brandColor ?? '#10B981';
  const officialOfferUrl = OFFICIAL_OFFER_URLS[domain] ?? `https://${domain}`;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
        <Link href="/" className="inline-flex items-center gap-1.5 hover:text-[var(--text-primary)]">
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to all offers
        </Link>
        <div className="flex items-center gap-4">
          <a
            href={officialOfferUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-medium text-sky-600 dark:text-sky-400 hover:underline"
          >
            Official Offers Page
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
          <Link
            href={`/analyze?url=${encodeURIComponent(`https://${domain}`)}`}
            className="inline-flex items-center gap-1 font-medium text-emerald-600 dark:text-emerald-400 hover:underline"
          >
            Open Stacking Engine
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Store Header */}
      <section className="card-surface rounded-2xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div
            className="w-14 h-14 rounded-2xl flex items-center justify-center text-white font-mono text-lg font-bold shadow-sm shrink-0"
            style={{ backgroundColor: color }}
          >
            {initials}
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
                {storeName}
              </h1>
              {platformMeta && (
                <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-[var(--surface-elevated)] text-[var(--text-secondary)] border border-[var(--surface-border)]">
                  {platformMeta.category}
                </span>
              )}
            </div>
            <div className="flex items-center gap-3 text-xs text-[var(--text-muted)] flex-wrap">
              <span className="font-mono">{domain}</span>
              <span>•</span>
              <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                <ShieldCheck className="w-3.5 h-3.5" />
                {storeCoupons.length} active {storeCoupons.length === 1 ? 'offer' : 'offers'}
              </span>
              {avgSuccess !== null && (
                <>
                  <span>•</span>
                  <span className="font-mono tabular-nums">{avgSuccess}% avg worked today</span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Inline Mini Stacking Estimator */}
        <div className="rounded-xl p-4 bg-[var(--surface-elevated)] border border-[var(--surface-border)] flex flex-col sm:flex-row sm:items-center gap-4 lg:min-w-[400px]">
          <div className="space-y-1 flex-1">
            <label htmlFor="store-cart" className="text-[11px] font-medium text-[var(--text-muted)]">
              Estimate savings on cart (₹)
            </label>
            <div className="flex items-center gap-2">
              <input
                id="store-cart"
                type="number"
                min="0"
                value={cartValue}
                onChange={(e) => setCartValue(e.target.value)}
                className="w-28 rounded-lg px-2.5 py-1.5 text-sm font-mono font-semibold bg-[var(--surface-card)] border border-[var(--surface-border)] text-[var(--text-primary)] focus:outline-none focus:border-emerald-500/60 tabular-nums"
              />
              <button
                type="button"
                onClick={() => setOnlyMyWallet((prev) => !prev)}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium border cursor-pointer ${
                  onlyMyWallet
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                    : 'bg-[var(--surface-card)] border-[var(--surface-border)] text-[var(--text-secondary)]'
                }`}
              >
                <CreditCard className="w-3 h-3" />
                {onlyMyWallet ? 'My Wallet' : 'All Cards'}
              </button>
            </div>
          </div>

          <div className="text-left sm:text-right border-t sm:border-t-0 sm:border-l border-[var(--surface-border)] pt-3 sm:pt-0 sm:pl-4 shrink-0">
            <div className="text-[11px] text-[var(--text-muted)] flex sm:justify-end items-center gap-1">
              {bestStack.appliedOffers.length >= 2 && <Layers className="w-3 h-3 text-emerald-500" />}
              Est. Final Payable
            </div>
            <div className="text-xl font-mono font-bold text-[var(--text-primary)] tabular-nums">
              {formatINR(bestStack.finalPayable)}
            </div>
            {bestStack.totalSavings > 0 && (
              <div className="text-[11px] font-mono font-semibold text-emerald-600 dark:text-emerald-400 inline-flex items-center gap-1 tabular-nums">
                <TrendingDown className="w-3 h-3" />
                Save {formatINR(bestStack.totalSavings)} ({bestStack.savingsPercent}%)
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Store Offer Filters */}
      {storeCoupons.length > 0 && (
        <section className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {[
            { id: 'all', label: 'All Offers', count: storeCoupons.length },
            {
              id: 'all_products',
              label: 'All Products',
              count: storeCoupons.filter((c) => getProductScope(c) === 'all_products').length,
            },
            {
              id: 'specific_product',
              label: 'Specific Product',
              count: storeCoupons.filter((c) => getProductScope(c) === 'specific_product').length,
            },
            {
              id: 'no_min',
              label: 'No Min Purchase',
              count: storeCoupons.filter((c) => isNoMinPurchase(c)).length,
            },
            {
              id: 'no_bank',
              label: 'No Card / Bank',
              count: storeCoupons.filter((c) => isNoBankRequired(c)).length,
            },
          ].map((item) => {
            const active = storeFilter === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setStoreFilter(item.id as StoreFilter)}
                className={`px-3 py-1 rounded-lg text-xs font-medium shrink-0 border transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                  active
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300 font-semibold'
                    : 'bg-[var(--surface-card)] border-[var(--surface-border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <span>{item.label}</span>
                <span className="font-mono text-[10px] opacity-75 tabular-nums">{item.count}</span>
              </button>
            );
          })}
        </section>
      )}

      {/* Offers Grid */}
      {storeCoupons.length > 0 ? (
        visibleCoupons.length > 0 ? (
          <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {visibleCoupons.map((coupon) => (
              <CouponCard key={coupon.id} coupon={coupon} cartValue={numericCart} />
            ))}
          </section>
        ) : (
          <section className="card-surface rounded-2xl p-8 text-center space-y-3">
            <p className="text-sm text-[var(--text-secondary)]">
              No offers match this filter for {storeName}.
            </p>
            <button
              type="button"
              onClick={() => setStoreFilter('all')}
              className="px-4 py-1.5 rounded-xl text-xs font-medium bg-[var(--surface-elevated)] border border-[var(--surface-border)] text-[var(--text-primary)] cursor-pointer"
            >
              Show All {storeCoupons.length} Offers
            </button>
          </section>
        )
      ) : (
        <section className="card-surface rounded-2xl p-10 text-center space-y-4">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            No public typed promo codes listed for {storeName} right now
          </h2>
          <p className="text-xs text-[var(--text-secondary)] max-w-md mx-auto">
            Many Indian stores issue account-specific or auto-applied offers directly inside their app/offers page instead of public codes. Check {storeName}&apos;s official offers page, or share a real working code you found.
          </p>
          <div className="flex items-center justify-center gap-3 flex-wrap">
            <a
              href={officialOfferUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-500 text-zinc-950 hover:bg-emerald-400"
            >
              Open {storeName} Official Offers
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <Link
              href="/submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium bg-[var(--surface-elevated)] border border-[var(--surface-border)] text-[var(--text-primary)]"
            >
              Submit a Working Code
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

