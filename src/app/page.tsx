'use client';

import Link from 'next/link';
import {
  ArrowRight,
  CreditCard,
  Link2,
  RotateCcw,
  Search,
  ShieldCheck,
  Store,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '@/components/AppProvider';
import { CouponCard } from '@/components/CouponCard';
import { CATEGORIES, PLATFORM_DIRECTORY } from '@/data/coupons';
import {
  categoryToSlug,
  isCouponWalletEligible,
  isNoMinPurchase,
  isProbablyUrl,
  normalizeDomain,
} from '@/lib/coupon-utils';
import type { Category } from '@/types/coupon';

export default function HomePage() {
  const { coupons, loading, wallet, matchWalletOnly, toggleMatchWallet } = useApp();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<Category>('All');
  const [noMinOnly, setNoMinOnly] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const looksLikeUrl = useMemo(() => isProbablyUrl(search), [search]);
  const detectedDomain = useMemo(
    () => (looksLikeUrl ? normalizeDomain(search) : ''),
    [looksLikeUrl, search],
  );

  const filteredCoupons = useMemo(() => {
    const q = search.trim().toLowerCase();
    const norm = q ? normalizeDomain(q) : '';

    return coupons.filter((c) => {
      if (category !== 'All' && c.category !== category) return false;
      if (matchWalletOnly && !isCouponWalletEligible(c, wallet)) return false;
      if (noMinOnly && !isNoMinPurchase(c)) return false;
      if (!q) return true;
      return (
        c.platform.toLowerCase().includes(q) ||
        c.domain.toLowerCase().includes(q) ||
        (norm && c.domain.includes(norm)) ||
        c.category.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        (c.terms && c.terms.toLowerCase().includes(q)) ||
        c.code.toLowerCase().includes(q)
      );
    });
  }, [coupons, category, search, matchWalletOnly, wallet, noMinOnly]);

  const topStores = useMemo(() => PLATFORM_DIRECTORY.slice(0, 12), []);

  const resetFilters = () => {
    setSearch('');
    setCategory('All');
    setNoMinOnly(false);
  };

  return (
    <div className="space-y-8">
      {/* Hero / Search */}
      <section className="space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--text-primary)]">
              Verified Indian Coupons &amp; Tracked Cashback
            </h1>
            <p className="text-sm text-[var(--text-secondary)] max-w-2xl">
              Only authorized affiliate-network and manually verified offers with clear terms, expiry dates, and{' '}
              <Link href="/affiliate-disclosure" className="underline text-[var(--text-primary)]">
                affiliate disclosure
              </Link>
              . Cashback always starts as pending — never instant.
            </p>
          </div>

          <div className="flex items-center gap-3 text-xs shrink-0 flex-wrap">
            <div className="px-3 py-2 rounded-xl card-surface flex items-center gap-2">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
              <span className="font-mono font-semibold text-[var(--text-primary)] tabular-nums">
                {coupons.length}
              </span>
              <span className="text-[var(--text-muted)]">verified offers live</span>
            </div>
            <Link
              href="/wallet"
              className="px-3 py-2 rounded-xl card-surface text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              Cashback Wallet →
            </Link>
          </div>
        </div>

        {/* Search Input */}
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
              placeholder="Search store (Amazon, Myntra, Swiggy), category, or paste a merchant URL..."
              className="w-full min-w-0 bg-transparent text-sm sm:text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none py-1.5"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Clear search"
                className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {looksLikeUrl && (
            <div className="mt-2 rounded-xl px-3.5 py-2.5 bg-emerald-500/10 border border-emerald-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <span className="text-emerald-800 dark:text-emerald-300">
                Detected domain <strong className="font-mono">{detectedDomain}</strong>
              </span>
              <Link
                href={`/store/${encodeURIComponent(detectedDomain)}`}
                className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-300 hover:underline"
              >
                Open Store Page
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* Categories Strip */}
      <section className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
          {CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium shrink-0 border transition-all cursor-pointer ${
                  active
                    ? 'bg-emerald-500 border-emerald-500 text-zinc-950 font-semibold'
                    : 'bg-[var(--surface-card)] border-[var(--surface-border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <button
            type="button"
            onClick={() => setNoMinOnly((prev) => !prev)}
            className={`px-3 py-1.5 rounded-xl text-xs font-medium border cursor-pointer ${
              noMinOnly
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                : 'bg-[var(--surface-card)] border-[var(--surface-border)] text-[var(--text-secondary)]'
            }`}
          >
            No Min Order
          </button>
          <button
            type="button"
            onClick={toggleMatchWallet}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border cursor-pointer ${
              matchWalletOnly
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                : 'bg-[var(--surface-card)] border-[var(--surface-border)] text-[var(--text-secondary)]'
            }`}
          >
            <CreditCard className="w-3.5 h-3.5" />
            <span>Match Wallet ({wallet.length})</span>
          </button>
        </div>
      </section>

      {/* Offers Grid or Honest Empty State */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
          <span>
            {loading
              ? 'Loading verified offers...'
              : `Showing ${filteredCoupons.length} verified ${filteredCoupons.length === 1 ? 'offer' : 'offers'}`}
          </span>
          {(search || category !== 'All' || noMinOnly || matchWalletOnly) && (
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

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {[1, 2, 3].map((n) => (
              <div key={n} className="card-surface rounded-2xl p-5 h-52 animate-pulse" />
            ))}
          </div>
        ) : filteredCoupons.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredCoupons.map((coupon) => (
              <CouponCard key={coupon.id} coupon={coupon} />
            ))}
          </div>
        ) : (
          <div className="card-surface rounded-2xl p-8 sm:p-12 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/12 border border-emerald-500/25 flex items-center justify-center mx-auto">
              <ShieldCheck className="w-6 h-6 text-emerald-500" />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-lg font-semibold text-[var(--text-primary)]">
                New verified offers coming soon
              </h2>
              <p className="text-xs sm:text-sm text-[var(--text-secondary)] max-w-lg mx-auto leading-relaxed">
                {coupons.length === 0
                  ? 'We removed all placeholder and unverified codes. Live offers will appear automatically once our authorized affiliate network feed (Cuelinks / Admitad) is connected and synced.'
                  : 'No verified offers match your current filters. Try clearing your search or category filter.'}
              </p>
            </div>
            <div className="flex items-center justify-center gap-2.5 flex-wrap">
              {coupons.length > 0 && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="px-4 py-2 rounded-xl text-xs font-medium bg-[var(--surface-elevated)] border border-[var(--surface-border)] text-[var(--text-primary)] cursor-pointer"
                >
                  Clear Filters
                </button>
              )}
              <Link
                href="/stores"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-500 text-zinc-950 hover:bg-emerald-400"
              >
                <Store className="w-3.5 h-3.5" />
                Browse Stores
              </Link>
              <Link
                href="/cashback-terms"
                className="px-4 py-2 rounded-xl text-xs font-medium bg-[var(--surface-elevated)] border border-[var(--surface-border)] text-[var(--text-primary)]"
              >
                How Cashback Works
              </Link>
            </div>
          </div>
        )}
      </section>

      {/* Top Stores */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">Top Stores</h2>
          <Link
            href="/stores"
            className="text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline inline-flex items-center gap-1"
          >
            View all {PLATFORM_DIRECTORY.length} stores
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
          {topStores.map((store) => (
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

      {/* Category SEO Directory Links */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold text-[var(--text-primary)]">Browse by Category</h2>
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.filter((c) => c !== 'All').map((cat) => (
            <Link
              key={cat}
              href={`/category/${categoryToSlug(cat)}`}
              className="px-3.5 py-2 rounded-xl card-surface text-xs font-medium text-[var(--text-secondary)] hover:text-emerald-600 dark:hover:text-emerald-400 hover:border-emerald-500/40 transition-colors"
            >
              {cat} →
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
