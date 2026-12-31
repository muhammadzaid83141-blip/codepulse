'use client';

import Link from 'next/link';
import {
  ArrowRight,
  CreditCard,
  Link2,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '@/components/AppProvider';
import { CouponCard } from '@/components/CouponCard';
import { CATEGORIES, PLATFORM_DIRECTORY } from '@/data/coupons';
import {
  calculateCouponDiscount,
  getProductScope,
  isCouponWalletEligible,
  isNoBankRequired,
  isNoMinPurchase,
  isProbablyUrl,
  normalizeDomain,
} from '@/lib/coupon-utils';
import type { Category } from '@/types/coupon';

type SortOption = 'score' | 'savings' | 'recent';
type DealFilter =
  | 'all'
  | 'all_products'
  | 'specific_product'
  | 'no_min'
  | 'no_bank'
  | 'mega'
  | 'cashback'
  | 'stackable';

export default function HomePage() {
  const { coupons, wallet, matchWalletOnly, toggleMatchWallet, openSubmitModal } = useApp();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<Category>('All');
  const [dealFilter, setDealFilter] = useState<DealFilter>('all');
  const [sortBy, setSortBy] = useState<SortOption>('score');
  const searchRef = useRef<HTMLInputElement>(null);

  // Command shortcut: / or Cmd/Ctrl+K focuses search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchRef.current?.focus();
      } else if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA' &&
        document.activeElement?.tagName !== 'SELECT'
      ) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const looksLikeUrl = useMemo(() => isProbablyUrl(search), [search]);
  const detectedDomain = useMemo(() => (looksLikeUrl ? normalizeDomain(search) : ''), [looksLikeUrl, search]);

  const eligibleCount = useMemo(
    () => coupons.filter((c) => isCouponWalletEligible(c, wallet)).length,
    [coupons, wallet],
  );

  const totalUserVotes = useMemo(
    () => coupons.reduce((acc, c) => acc + c.totalVotes, 0),
    [coupons],
  );

  const avgSuccessRate = useMemo(() => {
    const rated = coupons.filter((c) => c.successRate !== null);
    if (rated.length === 0) return null;
    const sum = rated.reduce((acc, c) => acc + (c.successRate ?? 0), 0);
    return Math.round(sum / rated.length);
  }, [coupons]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { All: coupons.length };
    for (const c of coupons) {
      counts[c.category] = (counts[c.category] ?? 0) + 1;
    }
    return counts;
  }, [coupons]);

  const brandCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const c of coupons) {
      counts[c.platform.toLowerCase()] = (counts[c.platform.toLowerCase()] ?? 0) + 1;
    }
    return counts;
  }, [coupons]);

  const dealFilterCounts = useMemo(
    () => ({
      all: coupons.length,
      all_products: coupons.filter((c) => getProductScope(c) === 'all_products').length,
      specific_product: coupons.filter((c) => getProductScope(c) === 'specific_product').length,
      no_min: coupons.filter((c) => isNoMinPurchase(c)).length,
      no_bank: coupons.filter((c) => isNoBankRequired(c)).length,
      mega: coupons.filter((c) => c.discountType === 'percent' && c.discountValue >= 75).length,
      cashback: coupons.filter((c) => c.offerKind === 'cashback').length,
      stackable: coupons.filter((c) => c.stackable).length,
    }),
    [coupons],
  );

  const filteredCoupons = useMemo(() => {
    const q = search.trim().toLowerCase();
    const norm = q ? normalizeDomain(q) : '';

    const matched = coupons.filter((c) => {
      if (category !== 'All' && c.category !== category) return false;
      if (matchWalletOnly && !isCouponWalletEligible(c, wallet)) return false;
      if (dealFilter === 'all_products' && getProductScope(c) !== 'all_products') return false;
      if (dealFilter === 'specific_product' && getProductScope(c) !== 'specific_product') {
        return false;
      }
      if (dealFilter === 'no_min' && !isNoMinPurchase(c)) return false;
      if (dealFilter === 'no_bank' && !isNoBankRequired(c)) return false;
      if (dealFilter === 'mega' && !(c.discountType === 'percent' && c.discountValue >= 75)) {
        return false;
      }
      if (dealFilter === 'cashback' && c.offerKind !== 'cashback') return false;
      if (dealFilter === 'stackable' && !c.stackable) return false;

      if (!q) return true;
      const scopeLabel =
        getProductScope(c) === 'specific_product' ? 'specific product' : 'all products sitewide';
      return (
        c.platform.toLowerCase().includes(q) ||
        c.domain.toLowerCase().includes(q) ||
        (norm && c.domain.includes(norm)) ||
        c.category.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        (c.applicableProduct && c.applicableProduct.toLowerCase().includes(q)) ||
        scopeLabel.includes(q) ||
        (isNoMinPurchase(c) && 'no min purchase zero minimum'.includes(q)) ||
        (isNoBankRequired(c) && 'no card bank needed any payment'.includes(q)) ||
        (c.paymentRequirement && c.paymentRequirement.toLowerCase().includes(q)) ||
        c.tags.some((t) => t.toLowerCase().includes(q))
      );
    });

    return [...matched].sort((a, b) => {
      if (sortBy === 'savings') {
        const refCartA = Math.max(a.minOrder, 2000);
        const refCartB = Math.max(b.minOrder, 2000);
        const netA = calculateCouponDiscount(a, refCartA);
        const netB = calculateCouponDiscount(b, refCartB);
        if (netB !== netA) return netB - netA;
      }
      if (sortBy === 'recent') {
        return new Date(b.lastVerifiedAt).getTime() - new Date(a.lastVerifiedAt).getTime();
      }
      const scoreA = a.successRate ?? 50;
      const scoreB = b.successRate ?? 50;
      if (scoreB !== scoreA) return scoreB - scoreA;
      return b.workedCount - a.workedCount;
    });
  }, [coupons, category, search, matchWalletOnly, wallet, sortBy, dealFilter]);

  const resetFilters = () => {
    setSearch('');
    setCategory('All');
    setDealFilter('all');
    setSortBy('score');
  };

  return (
    <div className="space-y-6">
      {/* Compact Command Header */}
      <section className="space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--text-primary)]">
              Real public codes, filtered by your wallet.
            </h1>
            <p className="text-sm text-[var(--text-secondary)] max-w-2xl">
              Sourced from official merchant offer pages & active trackers (checked Dec 31, 2026) with zero fake codes and zero pre-seeded votes. Click <strong className="font-medium text-[var(--text-primary)]">Source ↗</strong> on any card to check live eligibility.
            </p>
          </div>

          <div className="flex items-center gap-4 text-xs shrink-0 flex-wrap">
            <div className="px-3 py-2 rounded-xl card-surface flex items-center gap-2">
              <span className={`w-2 h-2 rounded-full ${avgSuccessRate !== null ? 'bg-emerald-500' : 'bg-sky-500'}`} />
              <span className="font-mono font-semibold text-[var(--text-primary)] tabular-nums">
                {avgSuccessRate !== null ? `${avgSuccessRate}%` : `${totalUserVotes}`}
              </span>
              <span className="text-[var(--text-muted)]">
                {avgSuccessRate !== null ? 'user success' : 'user votes yet'}
              </span>
            </div>
            <div className="px-3 py-2 rounded-xl card-surface flex items-center gap-2">
              <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                {eligibleCount}/{coupons.length}
              </span>
              <span className="text-[var(--text-muted)]">match your wallet</span>
            </div>
          </div>
        </div>

        {/* Command-style Search Input */}
        <div className="relative">
          <div className="card-surface rounded-2xl p-2 flex items-center gap-2 focus-within:border-emerald-500/60 transition-colors">
            <div className="pl-2.5 text-[var(--text-muted)] shrink-0">
              {looksLikeUrl ? (
                <Link2 className="w-5 h-5 text-emerald-500" />
              ) : (
                <Search className="w-5 h-5" />
              )}
            </div>
            <input
              ref={searchRef}
              id="global-coupon-search"
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search brand (Swiggy, Amazon), category (Food, SaaS), bank (HDFC), or paste a checkout URL..."
              className="w-full bg-transparent text-sm sm:text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none py-1.5"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Clear search"
                className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-elevated)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
            <kbd className="hidden sm:inline-flex items-center gap-1 px-2 py-1 mr-1 rounded-md text-[10px] font-mono text-[var(--text-muted)] bg-[var(--surface-elevated)] border border-[var(--surface-border)] shrink-0">
              ⌘K
            </kbd>
          </div>

          {/* Instant URL Detection Bar */}
          {looksLikeUrl && (
            <div className="mt-2 animate-fade-up rounded-xl px-3.5 py-2.5 bg-emerald-500/10 border border-emerald-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300">
                <Link2 className="w-4 h-4 shrink-0" />
                <span>
                  Detected domain <strong className="font-mono">{detectedDomain}</strong> — open the Stacking Engine to calculate exact final payable price.
                </span>
              </div>
              <Link
                href={`/analyze?url=${encodeURIComponent(search.trim())}`}
                className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-300 hover:underline shrink-0"
              >
                Analyze URL
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}
        </div>

        {/* Quick Merchant Shortcuts */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          <span className="text-[11px] font-medium text-[var(--text-muted)] mr-1 shrink-0">
            Quick:
          </span>
          {['Swiggy', 'Zomato', 'District', 'BigBasket', 'Amazon India', 'Flipkart', 'Myntra', 'Zepto', 'Meesho', 'Croma', "Domino's India", 'MakeMyTrip', 'Steam', 'Canva'].map(
            (brand) => {
              const cnt = brandCounts[brand.toLowerCase()] ?? 0;
              return (
                <button
                  key={brand}
                  type="button"
                  onClick={() => setSearch(search === brand ? '' : brand)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-medium shrink-0 border transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                    search.toLowerCase() === brand.toLowerCase()
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                      : 'bg-[var(--surface-card)] border-[var(--surface-border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <span>{brand}</span>
                  {cnt > 0 && (
                    <span className="font-mono text-[10px] opacity-70 tabular-nums">{cnt}</span>
                  )}
                </button>
              );
            },
          )}
        </div>
      </section>

      {/* Filter Bar: Category Pills + Wallet Toggle + Sort */}
      <section className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-1">
        <div
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1"
          role="tablist"
          aria-label="Filter by category"
        >
          {CATEGORIES.map((cat) => {
            const active = category === cat;
            const cnt = categoryCounts[cat] ?? 0;
            return (
              <button
                key={cat}
                role="tab"
                aria-selected={active}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium shrink-0 border transition-all cursor-pointer inline-flex items-center gap-1.5 ${
                  active
                    ? 'bg-emerald-500 border-emerald-500 text-zinc-950 font-semibold'
                    : 'bg-[var(--surface-card)] border-[var(--surface-border)] text-[var(--text-secondary)] hover:border-[var(--surface-border-strong)] hover:text-[var(--text-primary)]'
                }`}
              >
                <span>{cat}</span>
                <span className="font-mono text-[10px] opacity-75 tabular-nums">{cnt}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <button
            type="button"
            onClick={toggleMatchWallet}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-all cursor-pointer ${
              matchWalletOnly
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                : 'bg-[var(--surface-card)] border-[var(--surface-border)] text-[var(--text-secondary)]'
            }`}
          >
            <CreditCard className="w-3.5 h-3.5" />
            <span>{matchWalletOnly ? 'Wallet Matched' : 'Match My Wallet'}</span>
            <span className="font-mono text-[10px] opacity-80">({wallet.length})</span>
          </button>

          <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[var(--surface-card)] border border-[var(--surface-border)] text-xs">
            <SlidersHorizontal className="w-3.5 h-3.5 text-[var(--text-muted)]" />
            <label htmlFor="sort-select" className="sr-only">
              Sort offers
            </label>
            <select
              id="sort-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="bg-transparent text-[var(--text-primary)] font-medium focus:outline-none cursor-pointer"
            >
              <option value="score">Highest Success Rate</option>
              <option value="savings">Highest Net Savings</option>
              <option value="recent">Recently Verified</option>
            </select>
          </div>
        </div>
      </section>

      {/* Deal Highlight Filter Strip */}
      <section className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {[
            { id: 'all', label: 'All Deals', count: dealFilterCounts.all },
            { id: 'all_products', label: 'All Products', count: dealFilterCounts.all_products },
            { id: 'specific_product', label: 'Specific Product', count: dealFilterCounts.specific_product },
            { id: 'no_min', label: 'No Min Purchase', count: dealFilterCounts.no_min },
            { id: 'no_bank', label: 'No Card / Bank', count: dealFilterCounts.no_bank },
            { id: 'mega', label: '75%+ OFF', count: dealFilterCounts.mega },
            { id: 'cashback', label: 'Cashback Only', count: dealFilterCounts.cashback },
            { id: 'stackable', label: 'Stackable Only', count: dealFilterCounts.stackable },
          ].map((item) => {
            const active = dealFilter === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setDealFilter(item.id as DealFilter)}
                className={`px-3 py-1 rounded-lg text-xs font-medium shrink-0 border transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                  active && item.id === 'mega'
                    ? 'bg-amber-500/20 border-amber-500/45 text-amber-700 dark:text-amber-300 font-semibold'
                    : active && item.id === 'specific_product'
                      ? 'bg-violet-500/20 border-violet-500/45 text-violet-700 dark:text-violet-300 font-semibold'
                      : active && (item.id === 'no_min' || item.id === 'no_bank' || item.id === 'all_products')
                        ? 'bg-teal-500/20 border-teal-500/45 text-teal-700 dark:text-teal-300 font-semibold'
                        : active
                          ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300 font-semibold'
                          : 'bg-[var(--surface-card)] border-[var(--surface-border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <span>{item.label}</span>
                <span className="font-mono text-[10px] opacity-75 tabular-nums">{item.count}</span>
              </button>
            );
          })}
        </div>

        <Link
          href="/stores"
          className="text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline inline-flex items-center gap-1 shrink-0"
        >
          Browse all {PLATFORM_DIRECTORY.length} stores
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </section>

      {/* Results Header */}
      <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
        <span>
          Showing{' '}
          <strong className="font-mono text-[var(--text-primary)] tabular-nums">
            {filteredCoupons.length}
          </strong>{' '}
          {filteredCoupons.length === 1 ? 'offer' : 'offers'}
          {category !== 'All' && (
            <>
              {' '}in <strong className="text-[var(--text-primary)]">{category}</strong>
            </>
          )}
          {matchWalletOnly && (
            <>
              {' '}compatible with your <Link href="/wallet" className="text-emerald-600 dark:text-emerald-400 hover:underline">saved wallet</Link>
            </>
          )}
        </span>

        {(search || category !== 'All' || matchWalletOnly || dealFilter !== 'all') && (
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            Reset filters
          </button>
        )}
      </div>

      {/* Coupon Grid */}
      {filteredCoupons.length > 0 ? (
        <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredCoupons.map((coupon) => (
            <CouponCard key={coupon.id} coupon={coupon} />
          ))}
        </section>
      ) : (
        <section className="card-surface rounded-2xl p-10 text-center space-y-4">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              No matching offers found
            </h2>
            <p className="text-xs text-[var(--text-secondary)] max-w-md mx-auto">
              {matchWalletOnly
                ? 'Your saved wallet filter may be hiding offers for other bank cards. Try turning off Match My Wallet or adding more cards.'
                : 'Try a broader search term, clear the category filter, or contribute a working code to the community.'}
            </p>
          </div>
          <div className="flex items-center justify-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={resetFilters}
              className="px-4 py-2 rounded-xl text-xs font-medium bg-[var(--surface-elevated)] border border-[var(--surface-border)] text-[var(--text-primary)] cursor-pointer"
            >
              Clear Filters
            </button>
            <button
              type="button"
              onClick={openSubmitModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-500 text-zinc-950 hover:bg-emerald-400 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Submit a Code
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
