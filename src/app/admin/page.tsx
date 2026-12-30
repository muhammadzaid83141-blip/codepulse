'use client';

import Link from 'next/link';
import {
  AlertCircle,
  BarChart3,
  CheckCircle2,
  Clock,
  Loader2,
  Lock,
  LogIn,
  Shield,
  ThumbsUp,
  Upload,
  Users,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useApp } from '@/components/AppProvider';
import { getExpiryStatus } from '@/lib/coupon-utils';

const ADMIN_EMAIL = 'muhammadzaid83141@gmail.com';

const SAMPLE_RAW = `Swiggy: Flat ₹200 OFF above ₹699 with code FEST200 (HDFC Credit)
Flipkart: 15% off up to ₹1000 above ₹4000 code FKFEST15 (SBI Credit)
Zepto: Flat ₹75 Cashback above ₹399 with code PHONEPEZEP75 (PhonePe)`;

const SAMPLE_JSON = JSON.stringify(
  [
    {
      platform: 'Amazon India',
      domain: 'amazon.in',
      category: 'Shopping',
      code: 'AMZPRIME10',
      title: '10% Instant Discount up to ₹1,000',
      minOrder: 2000,
      paymentRequirement: 'ICICI Credit',
      expiryDate: '2027-02-28',
      stackable: true,
    },
  ],
  null,
  2,
);

interface IngestResult {
  summary: {
    received: number;
    added: number;
    updated: number;
    skipped: number;
    unparsed: number;
  };
}

export default function AdminPage() {
  const { coupons, user, signInWithGoogle, refreshCoupons, pushToast } = useApp();

  const [tab, setTab] = useState<'analytics' | 'ingest'>('analytics');
  const [nowMs, setNowMs] = useState<number | null>(null);

  const [mode, setMode] = useState<'raw' | 'json'>('raw');
  const [feedName, setFeedName] = useState('admin-console');
  const [updateExisting, setUpdateExisting] = useState(false);
  const [rawText, setRawText] = useState(SAMPLE_RAW);
  const [jsonText, setJsonText] = useState(SAMPLE_JSON);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<IngestResult | null>(null);

  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      setNowMs(Date.now());
    });
    return () => window.cancelAnimationFrame(id);
  }, []);

  const analytics = useMemo(() => {
    const total = coupons.length;
    const totalVotes = coupons.reduce((sum, c) => sum + c.totalVotes, 0);
    const rated = coupons.filter((c) => c.successRate !== null);
    const avgSuccess =
      rated.length > 0
        ? Math.round(rated.reduce((sum, c) => sum + (c.successRate ?? 0), 0) / rated.length)
        : 0;
    const community = coupons.filter((c) => c.source === 'community');

    const byCategory = new Map<string, number>();
    for (const c of coupons) {
      byCategory.set(c.category, (byCategory.get(c.category) ?? 0) + 1);
    }
    const categoryRows = Array.from(byCategory.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([category, count]) => ({
        category,
        count,
        percent: total > 0 ? Math.round((count / total) * 100) : 0,
      }));

    const topVoted = [...coupons]
      .sort((a, b) => {
        if (b.workedCount !== a.workedCount) return b.workedCount - a.workedCount;
        return (b.successRate ?? 0) - (a.successRate ?? 0);
      })
      .slice(0, 6);

    const expiringSoon =
      nowMs === null
        ? []
        : coupons
            .map((c) => ({ coupon: c, expiry: getExpiryStatus(c.expiryDate, nowMs) }))
            .filter((entry) => entry.expiry.status === 'expired' || entry.expiry.status === 'expiring-soon')
            .sort((a, b) => a.expiry.daysLeft - b.expiry.daysLeft);

    return {
      total,
      totalVotes,
      avgSuccess,
      community,
      categoryRows,
      topVoted,
      expiringSoon,
      platforms: new Set(coupons.map((c) => c.domain)).size,
    };
  }, [coupons, nowMs]);

  const isAdmin = Boolean(user && user.email === ADMIN_EMAIL);

  const handleIngest = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setResult(null);
    if (!user) return;

    let body: Record<string, unknown>;
    if (mode === 'raw') {
      if (!rawText.trim()) {
        setError('Paste at least one deal line to ingest.');
        return;
      }
      body = {
        feedName: feedName.trim() || 'admin-console',
        updateExisting,
        rawText,
      };
    } else {
      try {
        const parsed = JSON.parse(jsonText);
        if (!Array.isArray(parsed)) {
          setError('JSON payload must be an array of coupon objects.');
          return;
        }
        body = {
          feedName: feedName.trim() || 'admin-console',
          updateExisting,
          items: parsed,
        };
      } catch {
        setError('Invalid JSON syntax. Please check your array format.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const idToken = await user.getIdToken();
      const res = await fetch('/api/coupons/ingest', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || `Request failed (${res.status}).`);
        return;
      }
      setResult(data as IngestResult);
      await refreshCoupons();
      pushToast(
        `Ingested: ${data.summary.added} added, ${data.summary.updated} updated, ${data.summary.skipped} skipped`,
        'success',
      );
    } catch {
      setError('Network error while ingesting offers.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!user) {
    return (
      <div className="max-w-lg mx-auto card-surface rounded-2xl p-8 text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-[var(--surface-elevated)] border border-[var(--surface-border)] flex items-center justify-center mx-auto">
          <Lock className="w-5 h-5 text-emerald-500" />
        </div>
        <div className="space-y-1">
          <h1 className="text-xl font-semibold text-[var(--text-primary)]">
            Admin Console
          </h1>
          <p className="text-xs text-[var(--text-secondary)]">
            Sign in with the verified workspace owner account to view coupon analytics and bulk-import promo feeds.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void signInWithGoogle()}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-sm font-semibold cursor-pointer"
        >
          <LogIn className="w-4 h-4" />
          Sign in with Google
        </button>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="max-w-lg mx-auto card-surface rounded-2xl p-8 text-center space-y-3">
        <div className="w-12 h-12 rounded-2xl bg-rose-500/12 border border-rose-500/25 flex items-center justify-center mx-auto">
          <Shield className="w-5 h-5 text-rose-500" />
        </div>
        <h1 className="text-xl font-semibold text-[var(--text-primary)]">
          Access Restricted
        </h1>
        <p className="text-xs text-[var(--text-secondary)]">
          Signed in as <strong className="font-mono">{user.email}</strong>. This console is limited to the verified admin account.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--text-primary)] flex items-center gap-2.5">
            <Shield className="w-6 h-6 text-emerald-500" />
            Admin Console
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Monitor live verification health, expiring offers, and community submissions, or bulk-ingest new promo feeds.
          </p>
        </div>

        <div className="inline-flex rounded-xl p-1 bg-[var(--surface-elevated)] border border-[var(--surface-border)] self-start">
          <button
            type="button"
            onClick={() => setTab('analytics')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              tab === 'analytics'
                ? 'bg-emerald-500 text-zinc-950'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            Overview & Analytics
          </button>
          <button
            type="button"
            onClick={() => setTab('ingest')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              tab === 'ingest'
                ? 'bg-emerald-500 text-zinc-950'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Upload className="w-3.5 h-3.5" />
            Deal Ingest
          </button>
        </div>
      </section>

      {tab === 'analytics' ? (
        <div className="space-y-6">
          {/* KPI Grid */}
          <section className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            {[
              { label: 'Active Offers', value: analytics.total, accent: 'text-[var(--text-primary)]' },
              { label: 'Platforms', value: analytics.platforms, accent: 'text-[var(--text-primary)]' },
              { label: 'Avg Success', value: `${analytics.avgSuccess}%`, accent: 'text-emerald-600 dark:text-emerald-400' },
              { label: 'Total Votes', value: analytics.totalVotes.toLocaleString('en-IN'), accent: 'text-[var(--text-primary)]' },
              { label: 'Expiring ≤14d', value: analytics.expiringSoon.length, accent: 'text-amber-600 dark:text-amber-400' },
            ].map((kpi) => (
              <div key={kpi.label} className="card-surface rounded-2xl p-4 space-y-1">
                <p className="text-[11px] text-[var(--text-muted)]">{kpi.label}</p>
                <p className={`text-2xl font-mono font-bold tabular-nums ${kpi.accent}`}>
                  {kpi.value}
                </p>
              </div>
            ))}
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Category Breakdown */}
            <section className="lg:col-span-5 card-surface rounded-2xl p-5 space-y-4">
              <h2 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-emerald-500" />
                Offers by Category
              </h2>
              <div className="space-y-3">
                {analytics.categoryRows.map((row) => (
                  <div key={row.category} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[var(--text-primary)] font-medium">{row.category}</span>
                      <span className="font-mono text-[var(--text-muted)] tabular-nums">
                        {row.count} ({row.percent}%)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[var(--surface-elevated)] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                        style={{ width: `${Math.max(4, row.percent)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Top Voted Codes */}
            <section className="lg:col-span-7 card-surface rounded-2xl p-5 space-y-4">
              <h2 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
                <ThumbsUp className="w-4 h-4 text-emerald-500" />
                Top Verified Codes
              </h2>
              <div className="divide-y divide-[var(--surface-border)]">
                {analytics.topVoted.map((c) => (
                  <div key={c.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/store/${encodeURIComponent(c.domain)}`}
                          className="font-semibold text-[var(--text-primary)] hover:text-emerald-500 truncate"
                        >
                          {c.platform}
                        </Link>
                        <code className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-[var(--surface-elevated)] border border-[var(--surface-border)] text-[var(--text-secondary)]">
                          {c.code}
                        </code>
                      </div>
                      <p className="text-[var(--text-muted)] truncate mt-0.5">{c.title}</p>
                    </div>
                    <div className="text-right shrink-0 font-mono tabular-nums">
                      <div className="text-emerald-600 dark:text-emerald-400 font-semibold">
                        {c.successRate ?? '—'}%
                      </div>
                      <div className="text-[10px] text-[var(--text-muted)]">
                        {c.workedCount} worked
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Expiring Soon Watchlist */}
            <section className="card-surface rounded-2xl p-5 space-y-3">
              <h2 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-500" />
                Expiring Soon / Expired Watchlist ({analytics.expiringSoon.length})
              </h2>
              {analytics.expiringSoon.length > 0 ? (
                <div className="divide-y divide-[var(--surface-border)]">
                  {analytics.expiringSoon.slice(0, 6).map(({ coupon, expiry }) => (
                    <div key={coupon.id} className="py-2 flex items-center justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <span className="font-medium text-[var(--text-primary)]">{coupon.platform}</span>
                        <code className="ml-2 font-mono text-[11px] text-[var(--text-muted)]">{coupon.code}</code>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-md font-medium shrink-0 tabular-nums ${
                          expiry.status === 'expired'
                            ? 'bg-rose-500/12 text-rose-600 dark:text-rose-400'
                            : 'bg-amber-500/12 text-amber-700 dark:text-amber-300'
                        }`}
                      >
                        {expiry.label}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[var(--text-muted)] py-4 text-center">
                  All offers have more than 14 days remaining.
                </p>
              )}
            </section>

            {/* Community Submissions */}
            <section className="card-surface rounded-2xl p-5 space-y-3">
              <h2 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
                <Users className="w-4 h-4 text-amber-500" />
                Community Submissions ({analytics.community.length})
              </h2>
              {analytics.community.length > 0 ? (
                <div className="divide-y divide-[var(--surface-border)]">
                  {analytics.community.slice(0, 6).map((c) => (
                    <div key={c.id} className="py-2 flex items-center justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <span className="font-medium text-[var(--text-primary)]">{c.platform}</span>
                        <code className="ml-2 font-mono text-[11px] text-[var(--text-muted)]">{c.code}</code>
                        <p className="text-[11px] text-[var(--text-muted)] truncate">{c.title}</p>
                      </div>
                      <span className="font-mono text-[11px] text-[var(--text-secondary)] shrink-0">
                        {c.successRate === null ? 'Unverified' : `${c.successRate}%`}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[var(--text-muted)] py-4 text-center">
                  No community-submitted offers yet.
                </p>
              )}
            </section>
          </div>
        </div>
      ) : (
        <form onSubmit={handleIngest} className="card-surface rounded-2xl p-5 sm:p-6 space-y-4 max-w-4xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="inline-flex rounded-xl p-1 bg-[var(--surface-elevated)] border border-[var(--surface-border)] self-start">
              <button
                type="button"
                onClick={() => setMode('raw')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  mode === 'raw'
                    ? 'bg-emerald-500 text-zinc-950'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                Raw Deal Text
              </button>
              <button
                type="button"
                onClick={() => setMode('json')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  mode === 'json'
                    ? 'bg-emerald-500 text-zinc-950'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                JSON Batch
              </button>
            </div>

            <div className="flex items-center gap-3 flex-wrap">
              <input
                type="text"
                value={feedName}
                onChange={(e) => setFeedName(e.target.value)}
                placeholder="Feed tag"
                aria-label="Feed source name"
                className="w-36 rounded-lg px-2.5 py-1.5 text-xs font-mono bg-[var(--surface-elevated)] border border-[var(--surface-border)] text-[var(--text-primary)] focus:outline-none focus:border-emerald-500/60"
              />
              <label className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={updateExisting}
                  onChange={(e) => setUpdateExisting(e.target.checked)}
                  className="accent-emerald-500 w-3.5 h-3.5"
                />
                Update duplicates
              </label>
            </div>
          </div>

          {mode === 'raw' ? (
            <div className="space-y-1.5">
              <label htmlFor="raw-deal-input" className="text-xs font-medium text-[var(--text-secondary)]">
                One deal snippet per line
              </label>
              <textarea
                id="raw-deal-input"
                rows={8}
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                className="w-full rounded-xl p-3.5 text-xs font-mono bg-[var(--surface-elevated)] border border-[var(--surface-border)] text-[var(--text-primary)] focus:outline-none focus:border-emerald-500/60 leading-relaxed"
              />
            </div>
          ) : (
            <div className="space-y-1.5">
              <label htmlFor="json-deal-input" className="text-xs font-medium text-[var(--text-secondary)]">
                JSON array of offer objects
              </label>
              <textarea
                id="json-deal-input"
                rows={10}
                value={jsonText}
                onChange={(e) => setJsonText(e.target.value)}
                className="w-full rounded-xl p-3.5 text-xs font-mono bg-[var(--surface-elevated)] border border-[var(--surface-border)] text-[var(--text-primary)] focus:outline-none focus:border-emerald-500/60 leading-relaxed"
              />
            </div>
          )}

          {error && (
            <div className="rounded-xl p-3 bg-rose-500/10 border border-rose-500/25 text-rose-600 dark:text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {result && (
            <div className="rounded-xl p-4 bg-emerald-500/10 border border-emerald-500/30 space-y-2 text-xs">
              <div className="flex items-center gap-2 font-semibold text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="w-4 h-4" />
                Ingestion Complete
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 font-mono tabular-nums">
                <div className="p-2 rounded-lg bg-[var(--surface-card)] border border-[var(--surface-border)]">
                  <div className="text-[10px] text-[var(--text-muted)]">Received</div>
                  <div className="text-sm font-bold text-[var(--text-primary)]">{result.summary.received}</div>
                </div>
                <div className="p-2 rounded-lg bg-[var(--surface-card)] border border-[var(--surface-border)]">
                  <div className="text-[10px] text-[var(--text-muted)]">Added</div>
                  <div className="text-sm font-bold text-emerald-600 dark:text-emerald-400">{result.summary.added}</div>
                </div>
                <div className="p-2 rounded-lg bg-[var(--surface-card)] border border-[var(--surface-border)]">
                  <div className="text-[10px] text-[var(--text-muted)]">Updated</div>
                  <div className="text-sm font-bold text-sky-600 dark:text-sky-400">{result.summary.updated}</div>
                </div>
                <div className="p-2 rounded-lg bg-[var(--surface-card)] border border-[var(--surface-border)]">
                  <div className="text-[10px] text-[var(--text-muted)]">Skipped</div>
                  <div className="text-sm font-bold text-amber-600 dark:text-amber-400">{result.summary.skipped}</div>
                </div>
                <div className="p-2 rounded-lg bg-[var(--surface-card)] border border-[var(--surface-border)]">
                  <div className="text-[10px] text-[var(--text-muted)]">Unparsed</div>
                  <div className="text-sm font-bold text-rose-600 dark:text-rose-400">{result.summary.unparsed}</div>
                </div>
              </div>
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-zinc-950 text-sm font-semibold cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Ingesting...
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4" />
                  Run Ingestion
                </>
              )}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
