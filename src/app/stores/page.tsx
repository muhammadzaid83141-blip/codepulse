'use client';

import Link from 'next/link';
import { ArrowRight, Flame, Search, Store, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useApp } from '@/components/AppProvider';
import { CATEGORIES, PLATFORM_DIRECTORY } from '@/data/coupons';
import { normalizeDomain } from '@/lib/coupon-utils';
import type { Category } from '@/types/coupon';

export default function StoresDirectoryPage() {
  const { coupons } = useApp();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<Category>('All');
  const [liveOnly, setLiveOnly] = useState(false);

  const enrichedStores = useMemo(() => {
    return PLATFORM_DIRECTORY.map((platform) => {
      const storeCoupons = coupons.filter(
        (c) => normalizeDomain(c.domain) === platform.domain,
      );
      const rated = storeCoupons.filter((c) => c.successRate !== null);
      const avgSuccess =
        rated.length > 0
          ? Math.round(rated.reduce((acc, c) => acc + (c.successRate ?? 0), 0) / rated.length)
          : null;
      const topPct = storeCoupons.reduce(
        (max, c) => (c.discountType === 'percent' && c.discountValue > max ? c.discountValue : max),
        0,
      );
      const hasCashback = storeCoupons.some((c) => c.offerKind === 'cashback');
      const hasMega = storeCoupons.some(
        (c) => c.discountType === 'percent' && c.discountValue >= 75,
      );

      return {
        ...platform,
        offerCount: storeCoupons.length,
        avgSuccess,
        topPct,
        hasCashback,
        hasMega,
      };
    });
  }, [coupons]);

  const liveStoreCount = useMemo(
    () => enrichedStores.filter((s) => s.offerCount > 0).length,
    [enrichedStores],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return enrichedStores.filter((store) => {
      if (liveOnly && store.offerCount === 0) return false;
      if (category !== 'All' && store.category !== category) return false;
      if (!q) return true;
      return (
        store.platform.toLowerCase().includes(q) ||
        store.domain.toLowerCase().includes(q) ||
        store.category.toLowerCase().includes(q) ||
        store.aliases.some((a) => a.toLowerCase().includes(q))
      );
    });
  }, [enrichedStores, query, category, liveOnly]);

  const grouped = useMemo(() => {
    const map = new Map<string, typeof filtered>();
    for (const store of filtered) {
      const list = map.get(store.category) ?? [];
      list.push(store);
      map.set(store.category, list);
    }
    return Array.from(map.entries())
      .map(([cat, list]) => [
        cat,
        [...list].sort((a, b) => b.offerCount - a.offerCount || a.platform.localeCompare(b.platform)),
      ] as const)
      .sort((a, b) => {
        const aLive = a[1].filter((s) => s.offerCount > 0).length;
        const bLive = b[1].filter((s) => s.offerCount > 0).length;
        if (bLive !== aLive) return bLive - aLive;
        return b[1].length - a[1].length;
      });
  }, [filtered]);

  return (
    <div className="space-y-6">
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--text-primary)] flex items-center gap-2.5">
            <Store className="w-6 h-6 text-emerald-500" />
            Top Stores Directory
          </h1>
          <p className="text-sm text-[var(--text-secondary)] max-w-2xl">
            Browse all {PLATFORM_DIRECTORY.length} supported Indian and global merchants grouped by category with live offer counts, success rates, and mega discount highlights.
          </p>
        </div>

        <div className="card-surface rounded-xl px-3.5 py-2 flex items-center gap-3 text-xs shrink-0">
          <div>
            <span className="font-mono font-bold text-[var(--text-primary)] tabular-nums">
              {PLATFORM_DIRECTORY.length}
            </span>{' '}
            <span className="text-[var(--text-muted)]">stores</span>
          </div>
          <div className="w-px h-4 bg-[var(--surface-border)]" />
          <div>
            <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
              {coupons.length}
            </span>{' '}
            <span className="text-[var(--text-muted)]">live offers</span>
          </div>
        </div>
      </section>

      {/* Search + Category Filter */}
      <section className="space-y-3">
        <div className="card-surface rounded-2xl p-2 flex items-center gap-2 focus-within:border-emerald-500/60 transition-colors">
          <Search className="w-4 h-4 ml-2 text-[var(--text-muted)] shrink-0" />
          <input
            id="stores-search"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search store name or domain (e.g. BigBasket, District, FirstCry, PharmEasy, redBus)..."
            className="w-full bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none py-1.5"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear store search"
              className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
          <button
            type="button"
            onClick={() => setLiveOnly((prev) => !prev)}
            aria-pressed={liveOnly}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium shrink-0 border transition-all cursor-pointer inline-flex items-center gap-1.5 ${
              liveOnly
                ? 'bg-amber-500 border-amber-500 text-zinc-950 font-semibold'
                : 'bg-[var(--surface-card)] border-emerald-500/40 text-emerald-600 dark:text-emerald-400 hover:border-emerald-500'
            }`}
          >
            <Flame className="w-3.5 h-3.5" />
            <span>With Live Offers</span>
            <span className="font-mono text-[10px] opacity-80 tabular-nums">{liveStoreCount}</span>
          </button>
          <div className="w-px h-5 bg-[var(--surface-border)] shrink-0 mx-0.5" />
          {CATEGORIES.map((cat) => {
            const active = category === cat;
            const cnt =
              cat === 'All'
                ? enrichedStores.filter((s) => !liveOnly || s.offerCount > 0).length
                : enrichedStores.filter(
                    (s) => s.category === cat && (!liveOnly || s.offerCount > 0),
                  ).length;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium shrink-0 border transition-all cursor-pointer inline-flex items-center gap-1.5 ${
                  active
                    ? 'bg-emerald-500 border-emerald-500 text-zinc-950 font-semibold'
                    : 'bg-[var(--surface-card)] border-[var(--surface-border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <span>{cat}</span>
                <span className="font-mono text-[10px] opacity-75 tabular-nums">{cnt}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Grouped Store Grids */}
      {grouped.length > 0 ? (
        <div className="space-y-8">
          {grouped.map(([groupCategory, stores]) => (
            <section key={groupCategory} className="space-y-3">
              <div className="flex items-center justify-between border-b border-[var(--surface-border)] pb-2">
                <h2 className="text-base font-semibold text-[var(--text-primary)]">
                  {groupCategory}
                </h2>
                <span className="text-xs font-mono text-[var(--text-muted)] tabular-nums">
                  {stores.length} {stores.length === 1 ? 'store' : 'stores'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {stores.map((store) => (
                  <Link
                    key={store.domain}
                    href={`/store/${encodeURIComponent(store.domain)}`}
                    className="card-surface rounded-2xl p-4 flex flex-col justify-between gap-4 hover:border-emerald-500/45 transition-all group"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className="w-11 h-11 rounded-xl flex items-center justify-center text-white font-mono text-xs font-bold shrink-0 shadow-sm group-hover:scale-105 transition-transform"
                          style={{ backgroundColor: store.brandColor }}
                        >
                          {store.brandInitials}
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-semibold text-sm text-[var(--text-primary)] group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors truncate">
                            {store.platform}
                          </h3>
                          <p className="text-[11px] font-mono text-[var(--text-muted)] truncate">
                            {store.domain}
                          </p>
                        </div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-[var(--text-muted)] group-hover:text-emerald-500 group-hover:translate-x-0.5 transition-all shrink-0 mt-1" />
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {store.hasMega && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/25">
                          <Flame className="w-2.5 h-2.5" />
                          Up to {store.topPct}% OFF
                        </span>
                      )}
                      {store.hasCashback && (
                        <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-lime-500/12 text-lime-700 dark:text-lime-400 border border-lime-500/25">
                          Cashback
                        </span>
                      )}
                    </div>

                    <div className="pt-2.5 border-t border-[var(--surface-border)] flex items-center justify-between text-[11px] font-mono tabular-nums">
                      <span className="font-semibold text-[var(--text-primary)]">
                        {store.offerCount} {store.offerCount === 1 ? 'offer' : 'offers'}
                      </span>
                      <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                        {store.avgSuccess !== null ? `${store.avgSuccess}% worked` : 'Active'}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <div className="card-surface rounded-2xl p-10 text-center space-y-2">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">No stores found</h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Try searching another merchant name or clear your category filter.
          </p>
        </div>
      )}
    </div>
  );
}
