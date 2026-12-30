'use client';

import {
  AlertTriangle,
  CheckCircle2,
  CreditCard,
  Layers,
  Link2,
  Sparkles,
  TrendingDown,
} from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { Suspense, useMemo, useState } from 'react';
import { useApp } from '@/components/AppProvider';
import { CouponCard } from '@/components/CouponCard';
import {
  calculateCouponDiscount,
  computeBestStack,
  findPlatformByQuery,
  formatINR,
  isCouponWalletEligible,
  normalizeDomain,
} from '@/lib/coupon-utils';

const DEMO_URLS = [
  { label: 'Myntra Sneakers', url: 'https://www.myntra.com/sports-shoes/nike/air-zoom', cart: '3499' },
  { label: 'Swiggy Dinner', url: 'https://www.swiggy.com/checkout', cart: '699' },
  { label: 'Amazon Electronics', url: 'https://www.amazon.in/dp/B0CL9XYZ12', cart: '12999' },
  { label: 'MakeMyTrip Flight', url: 'https://www.makemytrip.com/flight/search', cart: '6400' },
  { label: 'Zepto Groceries', url: 'https://www.zeptonow.com/cart', cart: '549' },
];

function AnalyzeContent() {
  const searchParams = useSearchParams();
  const initialUrl = searchParams.get('url') ?? 'https://www.myntra.com/sports-shoes/nike/air-zoom';

  const { coupons, wallet } = useApp();
  const [urlInput, setUrlInput] = useState(initialUrl);
  const [cartInput, setCartInput] = useState('3499');
  const [onlyMyWallet, setOnlyMyWallet] = useState(true);

  const parsedDomain = useMemo(() => normalizeDomain(urlInput), [urlInput]);
  const platformEntry = useMemo(() => findPlatformByQuery(urlInput), [urlInput]);
  const numericCart = useMemo(() => {
    const val = Number(cartInput.replace(/[^0-9.]/g, ''));
    return Number.isFinite(val) && val > 0 ? val : 0;
  }, [cartInput]);

  const domainCoupons = useMemo(() => {
    if (!parsedDomain) return [];
    return coupons.filter((c) => {
      const cDom = normalizeDomain(c.domain);
      return (
        cDom === parsedDomain ||
        cDom.includes(parsedDomain) ||
        parsedDomain.includes(cDom) ||
        (platformEntry && c.platform.toLowerCase() === platformEntry.platform.toLowerCase())
      );
    });
  }, [coupons, parsedDomain, platformEntry]);

  const stackingResult = useMemo(
    () =>
      computeBestStack(
        domainCoupons,
        numericCart,
        wallet,
        onlyMyWallet,
        parsedDomain,
        platformEntry?.platform ?? null,
      ),
    [domainCoupons, numericCart, wallet, onlyMyWallet, parsedDomain, platformEntry],
  );

  const eligibleOffers = useMemo(
    () =>
      domainCoupons
        .filter((c) => {
          if (onlyMyWallet && !isCouponWalletEligible(c, wallet)) return false;
          return numericCart === 0 ? true : numericCart >= c.minOrder;
        })
        .sort(
          (a, b) =>
            calculateCouponDiscount(b, Math.max(numericCart, b.minOrder)) -
            calculateCouponDiscount(a, Math.max(numericCart, a.minOrder)),
        ),
    [domainCoupons, onlyMyWallet, wallet, numericCart],
  );

  const filteredOutOffers = useMemo(() => {
    const eligibleIds = new Set(eligibleOffers.map((e) => e.id));
    return domainCoupons
      .filter((c) => !eligibleIds.has(c.id))
      .map((c) => {
        const reasons: string[] = [];
        if (onlyMyWallet && !isCouponWalletEligible(c, wallet) && c.paymentRequirement) {
          reasons.push(`Requires ${c.paymentRequirement}`);
        }
        if (numericCart > 0 && numericCart < c.minOrder) {
          reasons.push(`Add ${formatINR(c.minOrder - numericCart)} more (min ${formatINR(c.minOrder)})`);
        }
        return { coupon: c, reasons };
      });
  }, [domainCoupons, eligibleOffers, onlyMyWallet, wallet, numericCart]);

  return (
    <div className="space-y-6">
      <section className="space-y-1.5">
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--text-primary)]">
          Smart URL Analyzer & Stacking Engine
        </h1>
        <p className="text-sm text-[var(--text-secondary)] max-w-2xl">
          Paste any shopping, food delivery, travel, or SaaS checkout link with your cart total. We compute the highest-saving stackable pair of platform code + bank/UPI offer.
        </p>
      </section>

      {/* Input Card */}
      <section className="card-surface rounded-2xl p-5 space-y-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7">
            <label htmlFor="analyze-url" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Product or Checkout URL
            </label>
            <div className="flex items-center gap-2 rounded-xl px-3.5 py-2.5 bg-[var(--surface-elevated)] border border-[var(--surface-border)] focus-within:border-emerald-500/60 transition-colors">
              <Link2 className="w-4 h-4 text-emerald-500 shrink-0" />
              <input
                id="analyze-url"
                type="text"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="https://www.myntra.com/..."
                className="w-full bg-transparent text-sm font-mono text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
              />
            </div>
          </div>

          <div className="lg:col-span-3">
            <label htmlFor="analyze-cart" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Cart Value (₹)
            </label>
            <div className="flex items-center gap-1.5 rounded-xl px-3.5 py-2.5 bg-[var(--surface-elevated)] border border-[var(--surface-border)] focus-within:border-emerald-500/60 transition-colors">
              <span className="font-mono text-sm text-[var(--text-muted)]">₹</span>
              <input
                id="analyze-cart"
                type="number"
                min="0"
                value={cartInput}
                onChange={(e) => setCartInput(e.target.value)}
                placeholder="2500"
                className="w-full bg-transparent text-sm font-mono font-semibold text-[var(--text-primary)] focus:outline-none tabular-nums"
              />
            </div>
          </div>

          <div className="lg:col-span-2 flex flex-col justify-end">
            <button
              type="button"
              onClick={() => setOnlyMyWallet((prev) => !prev)}
              className={`w-full py-2.5 px-3 rounded-xl text-xs font-medium border flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                onlyMyWallet
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                  : 'bg-[var(--surface-elevated)] border-[var(--surface-border)] text-[var(--text-secondary)]'
              }`}
            >
              <CreditCard className="w-3.5 h-3.5" />
              {onlyMyWallet ? 'My Wallet Only' : 'All Cards'}
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pt-1">
          <span className="text-[11px] text-[var(--text-muted)] shrink-0">Try preset:</span>
          {DEMO_URLS.map((demo) => (
            <button
              key={demo.label}
              type="button"
              onClick={() => {
                setUrlInput(demo.url);
                setCartInput(demo.cart);
              }}
              className="px-2.5 py-1 rounded-lg text-[11px] font-medium shrink-0 bg-[var(--surface-elevated)] border border-[var(--surface-border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-emerald-500/40 transition-colors cursor-pointer"
            >
              {demo.label} · {formatINR(Number(demo.cart))}
            </button>
          ))}
        </div>
      </section>

      {/* Stacking Engine Result Card */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 card-surface rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              {platformEntry && (
                <div
                  className="w-11 h-11 rounded-xl flex items-center justify-center text-white font-mono text-sm font-bold shrink-0"
                  style={{ backgroundColor: platformEntry.brandColor }}
                >
                  {platformEntry.brandInitials}
                </div>
              )}
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-semibold text-[var(--text-primary)]">
                    {stackingResult.platform ?? (parsedDomain || 'Unknown Store')}
                  </h2>
                  {stackingResult.appliedOffers.length >= 2 && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30">
                      <Layers className="w-2.5 h-2.5" />
                      {stackingResult.appliedOffers.length}x Stacked
                    </span>
                  )}
                </div>
                <p className="text-xs font-mono text-[var(--text-muted)]">
                  {parsedDomain || 'Paste a valid URL'}
                </p>
              </div>
            </div>

            {stackingResult.savingsPercent > 0 && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500 text-zinc-950 text-xs font-mono font-bold tabular-nums">
                <TrendingDown className="w-3.5 h-3.5" />
                Save {stackingResult.savingsPercent}%
              </span>
            )}
          </div>

          {/* Step-by-step stacking breakdown */}
          <div className="space-y-2.5 pt-2 border-t border-[var(--surface-border)]">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[var(--text-secondary)]">Cart Value</span>
              <span className="font-mono font-medium text-[var(--text-primary)] tabular-nums">
                {formatINR(stackingResult.originalPayable)}
              </span>
            </div>

            {stackingResult.appliedOffers.map((item) => (
              <div
                key={item.coupon.id}
                className="flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 bg-emerald-500/8 border border-emerald-500/20 text-sm"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-xs font-bold text-emerald-700 dark:text-emerald-300">
                      {item.coupon.code}
                    </span>
                    <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                      {item.label}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--text-secondary)] truncate mt-0.5">
                    {item.coupon.title}
                    {item.coupon.paymentRequirement ? ` • ${item.coupon.paymentRequirement}` : ''}
                  </p>
                </div>
                <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400 shrink-0 tabular-nums">
                  -{formatINR(item.discountAmount)}
                </span>
              </div>
            ))}

            {stackingResult.appliedOffers.length === 0 && (
              <div className="rounded-xl px-3.5 py-3 bg-[var(--surface-elevated)] border border-[var(--surface-border)] text-xs text-[var(--text-secondary)] flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
                <span>{stackingResult.reasoning}</span>
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-[var(--surface-border)] flex items-end justify-between gap-4">
            <div>
              <p className="text-xs text-[var(--text-muted)]">Estimated Final Payable</p>
              <p className="text-3xl font-mono font-bold tracking-tight text-[var(--text-primary)] tabular-nums">
                {formatINR(stackingResult.finalPayable)}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-[var(--text-muted)]">Net Total Savings</p>
              <p className="text-xl font-mono font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                {formatINR(stackingResult.totalSavings)}
              </p>
            </div>
          </div>
        </div>

        {/* Side Insight Panel */}
        <div className="lg:col-span-5 card-surface rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 text-xs font-semibold uppercase tracking-wide">
              <Sparkles className="w-4 h-4" />
              Stacking Engine Summary
            </div>
            <p className="text-sm text-[var(--text-primary)] leading-relaxed">
              {stackingResult.reasoning}
            </p>
            <div className="grid grid-cols-2 gap-3 pt-2">
              <div className="rounded-xl p-3 bg-[var(--surface-elevated)] border border-[var(--surface-border)]">
                <p className="text-[11px] text-[var(--text-muted)]">Eligible Codes</p>
                <p className="text-xl font-mono font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                  {stackingResult.eligibleCount}
                </p>
              </div>
              <div className="rounded-xl p-3 bg-[var(--surface-elevated)] border border-[var(--surface-border)]">
                <p className="text-[11px] text-[var(--text-muted)]">Filtered Out</p>
                <p className="text-xl font-mono font-semibold text-[var(--text-primary)] tabular-nums">
                  {stackingResult.ineligibleCount}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-xl p-3 bg-[var(--surface-elevated)] border border-[var(--surface-border)] text-xs text-[var(--text-secondary)] space-y-1">
            <p className="font-medium text-[var(--text-primary)] flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
              How stacking works
            </p>
            <p>
              Platform discount is applied first on the full cart value, then eligible bank instant discounts or UPI cashback apply on the remaining payable balance.
            </p>
          </div>
        </div>
      </section>

      {/* Eligible Codes Grid */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold text-[var(--text-primary)]">
          Eligible Offers for {stackingResult.platform ?? parsedDomain} ({eligibleOffers.length})
        </h2>
        {eligibleOffers.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {eligibleOffers.map((coupon) => (
              <CouponCard key={coupon.id} coupon={coupon} cartValue={numericCart} />
            ))}
          </div>
        ) : (
          <div className="card-surface rounded-2xl p-8 text-center text-sm text-[var(--text-secondary)]">
            No codes matched this URL and cart value. Try toggling &ldquo;All Cards&rdquo; or increasing the cart total.
          </div>
        )}
      </section>

      {/* Filtered / Ineligible Breakdown */}
      {filteredOutOffers.length > 0 && (
        <section className="space-y-3 pt-2">
          <h2 className="text-sm font-semibold text-[var(--text-secondary)]">
            Skipped / Ineligible for Current Cart or Wallet ({filteredOutOffers.length})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredOutOffers.map(({ coupon, reasons }) => (
              <div
                key={coupon.id}
                className="rounded-xl p-4 bg-[var(--surface-card)] border border-[var(--surface-border)] opacity-80 flex items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <code className="font-mono text-xs font-semibold text-[var(--text-secondary)]">
                      {coupon.code}
                    </code>
                    <span className="text-xs text-[var(--text-primary)] font-medium truncate">
                      {coupon.title}
                    </span>
                  </div>
                  <p className="text-[11px] text-amber-600 dark:text-amber-400 mt-1">
                    {reasons.join(' · ')}
                  </p>
                </div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[var(--surface-elevated)] text-[var(--text-muted)] shrink-0">
                  SKIPPED
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default function AnalyzePage() {
  return (
    <Suspense
      fallback={
        <div className="card-surface rounded-2xl p-8 text-sm text-[var(--text-secondary)]">
          Loading Smart URL Analyzer...
        </div>
      }
    >
      <AnalyzeContent />
    </Suspense>
  );
}
