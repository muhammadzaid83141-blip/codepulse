'use client';

import {
  AlertCircle,
  CheckCircle2,
  Copy,
  Loader2,
  Lock,
  LogIn,
  MessageSquare,
  Plus,
  RefreshCw,
  Shield,
  Store,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useApp } from '@/components/AppProvider';
import { CATEGORIES } from '@/data/coupons';
import { formatINR } from '@/lib/coupon-utils';
import { parseRawDealLines } from '@/lib/deal-parser';
import type { AdapterStatus } from '@/lib/affiliate/adapter';
import type {
  CashbackClaimRecord,
  FeedbackReportRecord,
  OfferRecord,
  StoreRecord,
  SyncRunRecord,
  TransactionRecord,
} from '@/types/affiliate';
import type { CouponCategory, NewCouponPayload } from '@/types/coupon';

const ADMIN_EMAIL = 'muhammadzaid83141@gmail.com';

interface AdminOverview {
  networks: AdapterStatus[];
  stores: StoreRecord[];
  offers: OfferRecord[];
  transactions: TransactionRecord[];
  syncRuns: SyncRunRecord[];
  claims: CashbackClaimRecord[];
  feedbackReports: FeedbackReportRecord[];
}

type AdminTab = 'sync' | 'stores' | 'offers' | 'manual' | 'transactions' | 'reports';

export default function AdminPage() {
  const { user, signInWithGoogle, refreshCoupons, pushToast } = useApp();
  const isAdmin = Boolean(user && user.email === ADMIN_EMAIL);

  const [tab, setTab] = useState<AdminTab>('sync');
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState<string | null>(null);
  const [syncBanner, setSyncBanner] = useState<string | null>(null);

  // Manual Offer Form (strictly requires source + expiry + terms)
  const [mStoreName, setMStoreName] = useState('');
  const [mStoreDomain, setMStoreDomain] = useState('');
  const [mCategory, setMCategory] = useState<CouponCategory>('Shopping');
  const [mTitle, setMTitle] = useState('');
  const [mCode, setMCode] = useState('');
  const [mOfferType, setMOfferType] = useState<'coupon' | 'deal'>('coupon');
  const [mMinOrder, setMMinOrder] = useState('0');
  const [mEndDate, setMEndDate] = useState('');
  const [mSourceLabel, setMSourceLabel] = useState('');
  const [mSourceUrl, setMSourceUrl] = useState('');
  const [mTrackingUrl, setMTrackingUrl] = useState('');
  const [mTerms, setMTerms] = useState('');
  const [mBusy, setMBusy] = useState(false);
  const [mError, setMError] = useState<string | null>(null);

  // Bulk / Telegram Deal Paste-Importer (still requires explicit source + expiry + terms)
  const [bulkText, setBulkText] = useState('');
  const [bulkSourceLabel, setBulkSourceLabel] = useState('');
  const [bulkSourceUrl, setBulkSourceUrl] = useState('');
  const [bulkEndDate, setBulkEndDate] = useState('');
  const [bulkTerms, setBulkTerms] = useState('');
  const [bulkParsed, setBulkParsed] = useState<NewCouponPayload[]>([]);
  const [bulkUnparsed, setBulkUnparsed] = useState<string[]>([]);
  const [bulkBusy, setBulkBusy] = useState(false);

  // Store Form
  const [sName, setSName] = useState('');
  const [sUrl, setSUrl] = useState('');
  const [sCategory, setSCategory] = useState<CouponCategory>('Shopping');
  const [sCashbackRate, setSCashbackRate] = useState('');
  const [sBusy, setSBusy] = useState(false);

  const loadOverview = useCallback(async () => {
    if (!user || user.email !== ADMIN_EMAIL) return;
    setLoading(true);
    try {
      const idToken = await user.getIdToken();
      const res = await fetch('/api/admin/overview', {
        headers: { Authorization: `Bearer ${idToken}` },
        cache: 'no-store',
      });
      if (res.ok) {
        setOverview((await res.json()) as AdminOverview);
      }
    } catch {
      // ignore transient errors
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!isAdmin) return;
    const id = window.requestAnimationFrame(() => {
      void loadOverview();
    });
    return () => window.cancelAnimationFrame(id);
  }, [isAdmin, loadOverview]);

  const handleSyncNow = async (network: 'cuelinks' | 'admitad') => {
    if (!user) return;
    setSyncing(network);
    setSyncBanner(null);
    try {
      const idToken = await user.getIdToken();
      const res = await fetch('/api/admin/sync', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ network }),
      });
      const data = await res.json();
      setSyncBanner(data.run?.message || data.error || 'Sync finished.');
      pushToast(
        data.run?.status === 'success'
          ? `Synced ${data.run.upserted_count} offers from ${network}`
          : data.run?.message || 'Sync skipped/failed',
        data.run?.status === 'success' ? 'success' : 'info',
      );
      await Promise.all([loadOverview(), refreshCoupons()]);
    } catch {
      setSyncBanner('Network error while triggering sync.');
    } finally {
      setSyncing(null);
    }
  };

  const handleCreateManualOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setMError(null);

    if (!mSourceLabel.trim() || !mEndDate.trim() || !mTerms.trim()) {
      setMError('Manual offers strictly require Source, Expiry Date, and Terms.');
      return;
    }

    setMBusy(true);
    try {
      const idToken = await user.getIdToken();
      const res = await fetch('/api/admin/offers', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          store_name: mStoreName.trim(),
          store_domain: mStoreDomain.trim(),
          category: mCategory,
          title: mTitle.trim(),
          code: mCode.trim() || null,
          offer_type: mOfferType,
          min_order: Number(mMinOrder) || 0,
          end_date: mEndDate.trim(),
          source_label: mSourceLabel.trim(),
          source_url: mSourceUrl.trim() || undefined,
          tracking_url: mTrackingUrl.trim() || null,
          terms: mTerms.trim(),
          cashback_eligible: Boolean(mTrackingUrl.trim()),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setMError(data.error || 'Failed to add manual offer.');
        return;
      }
      pushToast('Added manually verified offer!', 'success');
      setMTitle('');
      setMCode('');
      setMTerms('');
      setMSourceLabel('');
      setMSourceUrl('');
      setMTrackingUrl('');
      setMEndDate('');
      await Promise.all([loadOverview(), refreshCoupons()]);
    } catch {
      setMError('Network error while creating manual offer.');
    } finally {
      setMBusy(false);
    }
  };

  const handleParseBulk = () => {
    const { parsed, unparsed } = parseRawDealLines(bulkText);
    setBulkParsed(parsed);
    setBulkUnparsed(unparsed);
    if (parsed.length === 0) {
      pushToast('No deal lines could be parsed. Include platform + discount + code.', 'error');
    } else {
      pushToast(`Parsed ${parsed.length} offer(s) — verify details before importing.`, 'info');
    }
  };

  const handleImportBulk = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || bulkParsed.length === 0) return;
    if (!bulkSourceLabel.trim() || !bulkEndDate.trim() || !bulkTerms.trim()) {
      pushToast('Source, Expiry Date, and Terms are required for bulk import.', 'error');
      return;
    }
    setBulkBusy(true);
    let created = 0;
    try {
      const idToken = await user.getIdToken();
      for (const item of bulkParsed) {
        const res = await fetch('/api/admin/offers', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({
            store_name: item.platform,
            store_domain: item.domain || `${item.platform.toLowerCase().replace(/[^a-z0-9]+/g, '')}.com`,
            category: item.category,
            title: item.title,
            description: item.description,
            code: item.code && item.code !== 'NO-CODE' ? item.code : null,
            offer_type: item.code && item.code !== 'NO-CODE' ? 'coupon' : 'deal',
            discount_type: item.discountType,
            discount_value: item.discountValue,
            max_discount: item.maxDiscount,
            min_order: item.minOrder || 0,
            end_date: bulkEndDate,
            source_label: bulkSourceLabel.trim(),
            source_url: bulkSourceUrl.trim() || undefined,
            terms: bulkTerms.trim(),
            cashback_eligible: false,
          }),
        });
        if (res.ok) created += 1;
      }
      pushToast(`Imported ${created}/${bulkParsed.length} manually verified offer(s)!`, 'success');
      if (created > 0) {
        setBulkText('');
        setBulkParsed([]);
        setBulkUnparsed([]);
        await Promise.all([loadOverview(), refreshCoupons()]);
      }
    } finally {
      setBulkBusy(false);
    }
  };

  const handleSaveStore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !sName.trim() || !sUrl.trim()) return;
    setSBusy(true);
    try {
      const idToken = await user.getIdToken();
      const res = await fetch('/api/admin/stores', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          name: sName.trim(),
          website_url: sUrl.trim(),
          category: sCategory,
          cashback_rate: sCashbackRate.trim() ? Number(sCashbackRate) : null,
        }),
      });
      if (res.ok) {
        pushToast(`Saved store ${sName}`, 'success');
        setSName('');
        setSUrl('');
        setSCashbackRate('');
        await loadOverview();
      }
    } finally {
      setSBusy(false);
    }
  };

  const handleDeleteOffer = async (id: string) => {
    if (!user) return;
    const idToken = await user.getIdToken();
    const res = await fetch(`/api/coupons/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${idToken}` },
    });
    if (res.ok) {
      pushToast('Offer deleted', 'info');
      await Promise.all([loadOverview(), refreshCoupons()]);
    }
  };

  const handleUpdateClaimStatus = async (
    id: string,
    status: CashbackClaimRecord['status'],
  ) => {
    if (!user) return;
    const idToken = await user.getIdToken();
    const res = await fetch(`/api/admin/claims/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      pushToast(`Claim marked ${status}`, 'success');
      await loadOverview();
    } else {
      pushToast('Failed to update claim status', 'error');
    }
  };

  const handleUpdateTransactionStatus = async (
    id: string,
    status: TransactionRecord['status'],
  ) => {
    if (!user) return;
    const idToken = await user.getIdToken();
    const res = await fetch(`/api/admin/transactions/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      pushToast(`Transaction marked ${status}`, 'success');
      await loadOverview();
    } else {
      pushToast('Failed to update transaction status', 'error');
    }
  };

  if (!user) {
    return (
      <div className="max-w-lg mx-auto card-surface rounded-2xl p-8 text-center space-y-4">
        <Lock className="w-6 h-6 text-emerald-500 mx-auto" />
        <h1 className="text-xl font-semibold text-[var(--text-primary)]">Admin Console</h1>
        <p className="text-xs text-[var(--text-secondary)]">
          Sign in with the verified admin Google account to manage Cuelinks/Admitad sync, stores, offers, transactions, and claims.
        </p>
        <button
          type="button"
          onClick={() => void signInWithGoogle()}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 text-zinc-950 text-sm font-semibold cursor-pointer"
        >
          <LogIn className="w-4 h-4" />
          Sign in with Google
        </button>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="max-w-lg mx-auto card-surface rounded-2xl p-8 text-center space-y-2">
        <Shield className="w-6 h-6 text-rose-500 mx-auto" />
        <h1 className="text-xl font-semibold text-[var(--text-primary)]">Access Restricted</h1>
        <p className="text-xs text-[var(--text-secondary)]">
          Signed in as <strong className="font-mono">{user.email}</strong>. Admin access required.
        </p>
      </div>
    );
  }

  const inputCls =
    'w-full rounded-xl px-3 py-2 text-xs bg-[var(--surface-elevated)] border border-[var(--surface-border)] text-[var(--text-primary)] focus:outline-none focus:border-emerald-500/60';

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--text-primary)] flex items-center gap-2.5">
            <Shield className="w-6 h-6 text-emerald-500" />
            Admin Console
          </h1>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
            Affiliate sync status, stores, offers, manual verified add, transactions, claims &amp; feedback reports.
          </p>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {[
            { id: 'sync', label: 'Sync Status' },
            { id: 'stores', label: `Stores (${overview?.stores.length ?? 0})` },
            { id: 'offers', label: `Offers (${overview?.offers.length ?? 0})` },
            { id: 'manual', label: 'Manual Add' },
            { id: 'transactions', label: `Transactions (${overview?.transactions.length ?? 0})` },
            { id: 'reports', label: `Claims & Feedback` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as AdminTab)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0 cursor-pointer border ${
                tab === t.id
                  ? 'bg-emerald-500 border-emerald-500 text-zinc-950'
                  : 'bg-[var(--surface-card)] border-[var(--surface-border)] text-[var(--text-secondary)]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {loading && !overview && (
        <div className="card-surface rounded-2xl p-6 text-xs text-[var(--text-muted)]">
          Loading admin overview...
        </div>
      )}

      {/* SYNC STATUS */}
      {tab === 'sync' && (
        <div className="space-y-4">
          {syncBanner && (
            <div className="rounded-xl p-3.5 bg-sky-500/10 border border-sky-500/30 text-xs text-sky-800 dark:text-sky-200">
              {syncBanner}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(overview?.networks ?? []).map((net) => (
              <div key={net.network} className="card-surface rounded-2xl p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-base font-semibold capitalize text-[var(--text-primary)]">
                    {net.network} Adapter
                  </h2>
                  <span
                    className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                      net.configured
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                        : 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30'
                    }`}
                  >
                    {net.configured ? 'Configured' : 'Awaiting API Key'}
                  </span>
                </div>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{net.message}</p>
                {net.missingEnvVars.length > 0 && (
                  <p className="text-[11px] font-mono text-[var(--text-muted)]">
                    Missing env: {net.missingEnvVars.join(', ')}
                  </p>
                )}
                <button
                  type="button"
                  disabled={syncing !== null}
                  onClick={() => void handleSyncNow(net.network === 'admitad' ? 'admitad' : 'cuelinks')}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-xs font-semibold cursor-pointer disabled:opacity-60"
                >
                  {syncing === net.network ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <RefreshCw className="w-3.5 h-3.5" />
                  )}
                  Sync offers now
                </button>
              </div>
            ))}
          </div>

          <div className="card-surface rounded-2xl p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">Last Sync Runs</h2>
            {overview && overview.syncRuns.length > 0 ? (
              <div className="divide-y divide-[var(--surface-border)] text-xs">
                {overview.syncRuns.map((run) => (
                  <div key={run.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="min-w-0">
                      <span className="font-semibold capitalize text-[var(--text-primary)]">{run.network}</span>
                      <span className="ml-2 text-[var(--text-muted)] font-mono">{run.finished_at.slice(0, 19).replace('T', ' ')}Z</span>
                      <p className="text-[var(--text-secondary)] truncate">{run.message}</p>
                    </div>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full border border-[var(--surface-border)] capitalize shrink-0">
                      {run.status} · +{run.upserted_count} / -{run.deactivated_count}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[var(--text-muted)]">No sync runs recorded yet.</p>
            )}
          </div>

          <div className="card-surface rounded-2xl p-5 space-y-4">
            <div className="space-y-1">
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                Cuelinks Postback &amp; Environment Setup
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Set your API keys directly in Cloud Run environment variables (or local <code className="font-mono">.env</code>) — never paste secrets in chat.
              </p>
            </div>

            <div className="space-y-1.5">
              <p className="text-[11px] font-medium text-[var(--text-secondary)]">Postback URL</p>
              <div className="flex items-center gap-2">
                <code className="flex-1 min-w-0 truncate rounded-xl px-3 py-2 text-xs font-mono bg-[var(--surface-elevated)] border border-[var(--surface-border)] text-[var(--text-primary)]">
                  https://codepulse-deals.cloud.run/api/postback/cuelinks
                </code>
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard.writeText('https://codepulse-deals.cloud.run/api/postback/cuelinks');
                    pushToast('Copied Cuelinks postback URL', 'success');
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-[var(--surface-elevated)] border border-[var(--surface-border)] hover:border-emerald-500/40 text-[var(--text-primary)] cursor-pointer shrink-0"
                >
                  <Copy className="w-3.5 h-3.5" />
                  Copy
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl p-3.5 bg-[var(--surface-elevated)] border border-[var(--surface-border)] space-y-1.5">
                <p className="font-semibold text-[var(--text-primary)]">Required Env Vars</p>
                <p className="font-mono text-[11px] text-[var(--text-secondary)] leading-relaxed">
                  CUELINKS_API_KEY<br />
                  CUELINKS_CHANNEL_ID (optional)<br />
                  CUELINKS_POSTBACK_SECRET<br />
                  ADMITAD_API_KEY (future)<br />
                  ADMITAD_PUBLISHER_ID (future)<br />
                  CASHBACK_SHARE_RATIO (default 0.5)
                </p>
              </div>
              <div className="rounded-xl p-3.5 bg-[var(--surface-elevated)] border border-[var(--surface-border)] space-y-1.5">
                <p className="font-semibold text-[var(--text-primary)]">Postback Status Mapping</p>
                <p className="font-mono text-[11px] text-[var(--text-secondary)] leading-relaxed">
                  pending → pending<br />
                  validated / payable → confirmed<br />
                  paid → paid<br />
                  rejected / cancelled → reversed
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="text-[11px] font-medium text-[var(--text-secondary)]">Manual / Cron Sync Command</p>
              <code className="block rounded-xl p-3 text-[11px] font-mono bg-[var(--surface-elevated)] border border-[var(--surface-border)] text-[var(--text-secondary)] overflow-x-auto whitespace-pre">
                {`curl -X POST https://codepulse-deals.cloud.run/api/admin/sync \\\n  -H "Content-Type: application/json" \\\n  -H "x-ingest-key: <YOUR_CODEPULSE_INGEST_KEY>" \\\n  -d '{"network":"cuelinks"}'`}
              </code>
            </div>
          </div>
        </div>
      )}

      {/* STORES */}
      {tab === 'stores' && (
        <div className="space-y-4">
          <form onSubmit={handleSaveStore} className="card-surface rounded-2xl p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
              <Store className="w-4 h-4 text-emerald-500" />
              Add / Update Store Metadata
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <input required value={sName} onChange={(e) => setSName(e.target.value)} placeholder="Store name" className={inputCls} />
              <input required value={sUrl} onChange={(e) => setSUrl(e.target.value)} placeholder="https://merchant.example" className={inputCls} />
              <select value={sCategory} onChange={(e) => setSCategory(e.target.value as CouponCategory)} className={inputCls}>
                {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <input type="number" step="0.1" value={sCashbackRate} onChange={(e) => setSCashbackRate(e.target.value)} placeholder="Real cashback % (optional)" className={inputCls} />
            </div>
            <button type="submit" disabled={sBusy} className="px-4 py-2 rounded-xl bg-emerald-500 text-zinc-950 text-xs font-semibold cursor-pointer">
              Save Store
            </button>
          </form>

          <div className="card-surface rounded-2xl p-5 divide-y divide-[var(--surface-border)] text-xs">
            {overview && overview.stores.length > 0 ? (
              overview.stores.map((s) => (
                <div key={s.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div>
                    <strong className="text-[var(--text-primary)]">{s.name}</strong>
                    <span className="ml-2 font-mono text-[var(--text-muted)]">{s.website_url}</span>
                  </div>
                  <div className="font-mono text-[11px] text-[var(--text-secondary)]">
                    {s.cashback_rate ? `${s.cashback_rate}% pending CB` : 'No CB rate set'}
                  </div>
                </div>
              ))
            ) : (
              <p className="text-xs text-[var(--text-muted)] py-3">No affiliate stores synced yet.</p>
            )}
          </div>
        </div>
      )}

      {/* OFFERS */}
      {tab === 'offers' && (
        <div className="card-surface rounded-2xl p-5 divide-y divide-[var(--surface-border)] text-xs">
          {overview && overview.offers.length > 0 ? (
            overview.offers.map((o) => (
              <div key={o.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <strong className="text-[var(--text-primary)]">{o.store_name}</strong>
                    <code className="px-1.5 py-0.5 rounded bg-[var(--surface-elevated)] font-mono">
                      {o.code || 'No code needed'}
                    </code>
                    <span className="text-[10px] px-2 py-0.5 rounded-full border border-[var(--surface-border)]">
                      {o.verification_status}
                    </span>
                    <span className="text-[10px] font-mono text-[var(--text-muted)]">
                      Exp {o.end_date} · {o.status}
                    </span>
                  </div>
                  <p className="text-[var(--text-secondary)] truncate mt-0.5">{o.title}</p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleDeleteOffer(o.id)}
                  className="p-1.5 rounded-lg border border-[var(--surface-border)] text-rose-600 dark:text-rose-400 cursor-pointer self-start sm:self-center"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          ) : (
            <p className="text-xs text-[var(--text-muted)] py-4 text-center">
              No live offers yet. Sync Cuelinks or add a manually verified offer with source + expiry + terms.
            </p>
          )}
        </div>
      )}

      {/* MANUAL OFFER ADD */}
      {tab === 'manual' && (
        <div className="space-y-6 max-w-3xl">
          <form onSubmit={handleCreateManualOffer} className="card-surface rounded-2xl p-5 space-y-4">
            <div className="space-y-1">
              <h2 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
                <Plus className="w-4 h-4 text-emerald-500" />
                Add Manually Verified Offer
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Every manual offer strictly requires <strong>Source</strong>, <strong>Expiry Date</strong>, and <strong>Terms</strong>. Marked as <code>manually_verified</code>.
              </p>
            </div>
            {mError && (
              <div className="rounded-xl p-3 bg-rose-500/10 border border-rose-500/25 text-xs text-rose-600 dark:text-rose-300 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {mError}
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input required value={mStoreName} onChange={(e) => setMStoreName(e.target.value)} placeholder="Store name *" className={inputCls} />
              <input required value={mStoreDomain} onChange={(e) => setMStoreDomain(e.target.value)} placeholder="Store domain (e.g. merchant.com) *" className={inputCls} />
              <select value={mCategory} onChange={(e) => setMCategory(e.target.value as CouponCategory)} className={inputCls}>
                {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <select value={mOfferType} onChange={(e) => setMOfferType(e.target.value as 'coupon' | 'deal')} className={inputCls}>
                <option value="coupon">Coupon (has code)</option>
                <option value="deal">Deal (No code needed)</option>
              </select>
              <input required value={mTitle} onChange={(e) => setMTitle(e.target.value)} placeholder="Offer title *" className={inputCls} />
              <input value={mCode} onChange={(e) => setMCode(e.target.value)} placeholder="Code (leave blank if No code needed)" className={inputCls} />
              <input type="number" min="0" value={mMinOrder} onChange={(e) => setMMinOrder(e.target.value)} placeholder="Min order (₹, 0 if none)" className={inputCls} />
              <input required type="date" value={mEndDate} onChange={(e) => setMEndDate(e.target.value)} aria-label="Expiry date" className={inputCls} />
              <input required value={mSourceLabel} onChange={(e) => setMSourceLabel(e.target.value)} placeholder="Verification source (e.g. Official Merchant Page) *" className={inputCls} />
              <input value={mSourceUrl} onChange={(e) => setMSourceUrl(e.target.value)} placeholder="Source URL (https://...)" className={inputCls} />
            </div>
            <input value={mTrackingUrl} onChange={(e) => setMTrackingUrl(e.target.value)} placeholder="Affiliate tracking URL (optional)" className={inputCls} />
            <textarea required rows={3} value={mTerms} onChange={(e) => setMTerms(e.target.value)} placeholder="Full terms & conditions *" className={inputCls} />
            <button type="submit" disabled={mBusy} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 text-zinc-950 text-xs font-semibold cursor-pointer disabled:opacity-60">
              {mBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
              Save Manually Verified Offer
            </button>
          </form>

          <form onSubmit={handleImportBulk} className="card-surface rounded-2xl p-5 space-y-4">
            <div className="space-y-1">
              <h2 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-emerald-500" />
                Bulk Paste Importer (Verified Telegram / Merchant Snippets)
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Paste deal lines from Telegram channels or sites you have personally tested (one offer per line). CodePulse parses codes &amp; discounts for review and still requires <strong>Source</strong>, <strong>Expiry Date</strong>, and <strong>Terms</strong> before saving.
              </p>
            </div>
            <textarea
              rows={4}
              value={bulkText}
              onChange={(e) => setBulkText(e.target.value)}
              placeholder={'One deal per line, e.g.:\nFNP flat 15% off above 999 code: FCD15S\nIGP flat 10% off above 499 code: IGP10'}
              className={inputCls}
            />
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleParseBulk}
                disabled={!bulkText.trim()}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                Parse &amp; Preview Lines
              </button>
              {bulkParsed.length > 0 && (
                <span className="text-xs text-emerald-500 font-medium">
                  Ready to verify &amp; import: {bulkParsed.length} offer(s)
                </span>
              )}
              {bulkUnparsed.length > 0 && (
                <span className="text-xs text-amber-500">
                  Skipped {bulkUnparsed.length} unparsed line(s)
                </span>
              )}
            </div>

            {bulkParsed.length > 0 && (
              <div className="space-y-3 pt-2 border-t border-[var(--surface-border)]">
                <div className="max-h-48 overflow-y-auto space-y-2 pr-1">
                  {bulkParsed.map((item, idx) => (
                    <div
                      key={`${item.platform}_${item.code}_${idx}`}
                      className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface-muted)] px-3 py-2 text-xs flex flex-wrap items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <span className="font-semibold text-[var(--text-primary)]">{item.platform}</span>{' '}
                        <span className="text-[var(--text-secondary)]">· {item.title}</span>
                      </div>
                      <code className="rounded bg-emerald-500/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-emerald-500">
                        {item.code || 'NO-CODE'}
                      </code>
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input required value={bulkSourceLabel} onChange={(e) => setBulkSourceLabel(e.target.value)} placeholder="Source (e.g. Verified @mychannel / tested) *" className={inputCls} />
                  <input value={bulkSourceUrl} onChange={(e) => setBulkSourceUrl(e.target.value)} placeholder="Source URL (https://...)" className={inputCls} />
                  <input required type="date" value={bulkEndDate} onChange={(e) => setBulkEndDate(e.target.value)} aria-label="Bulk expiry date" className={inputCls} />
                </div>
                <textarea required rows={2} value={bulkTerms} onChange={(e) => setBulkTerms(e.target.value)} placeholder="Shared terms & eligibility notes *" className={inputCls} />
                <button
                  type="submit"
                  disabled={bulkBusy}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 text-zinc-950 text-xs font-semibold cursor-pointer disabled:opacity-60"
                >
                  {bulkBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                  Import {bulkParsed.length} Verified Offer(s)
                </button>
              </div>
            )}
          </form>
        </div>
      )}

      {/* TRANSACTIONS */}
      {tab === 'transactions' && (
        <div className="card-surface rounded-2xl p-5 overflow-x-auto">
          {overview && overview.transactions.length > 0 ? (
            <table className="w-full text-xs text-left min-w-[600px]">
              <thead className="border-b border-[var(--surface-border)] text-[var(--text-muted)]">
                <tr>
                  <th className="py-2 pr-3">ID</th>
                  <th className="py-2 pr-3">Sub ID</th>
                  <th className="py-2 pr-3 text-right">Sale</th>
                  <th className="py-2 pr-3 text-right">Commission</th>
                  <th className="py-2 pr-3 text-right">User CB</th>
                  <th className="py-2 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--surface-border)] font-mono">
                {overview.transactions.map((t) => (
                  <tr key={t.id}>
                    <td className="py-2 pr-3">{t.network_transaction_id}</td>
                    <td className="py-2 pr-3 text-[var(--text-muted)]">{t.sub_id}</td>
                    <td className="py-2 pr-3 text-right">{formatINR(t.sale_amount)}</td>
                    <td className="py-2 pr-3 text-right">{formatINR(t.commission)}</td>
                    <td className="py-2 pr-3 text-right">{formatINR(t.user_cashback)}</td>
                    <td className="py-2 text-right font-sans">
                      <select
                        value={t.status}
                        aria-label={`Status for ${t.network_transaction_id}`}
                        onChange={(e) =>
                          void handleUpdateTransactionStatus(
                            t.id,
                            e.target.value as TransactionRecord['status'],
                          )
                        }
                        className="rounded-lg px-2 py-1 text-[11px] bg-[var(--surface-elevated)] border border-[var(--surface-border)] text-[var(--text-primary)] capitalize cursor-pointer"
                      >
                        <option value="pending">pending</option>
                        <option value="confirmed">confirmed</option>
                        <option value="paid">paid</option>
                        <option value="reversed">reversed</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="text-xs text-[var(--text-muted)] py-4 text-center">No affiliate transactions received yet.</p>
          )}
        </div>
      )}

      {/* CLAIMS & FEEDBACK */}
      {tab === 'reports' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="card-surface rounded-2xl p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">Missing Cashback Claims</h2>
            {overview && overview.claims.length > 0 ? (
              <div className="divide-y divide-[var(--surface-border)] text-xs">
                {overview.claims.map((c) => (
                  <div key={c.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="space-y-0.5 min-w-0">
                      <strong className="text-[var(--text-primary)]">{c.store_name} · #{c.order_id}</strong>
                      <p className="text-[var(--text-secondary)] truncate">
                        {c.user_email || c.user_id} · {c.order_date} · {formatINR(c.order_amount)}
                      </p>
                    </div>
                    <select
                      value={c.status}
                      aria-label={`Claim status for ${c.order_id}`}
                      onChange={(e) =>
                        void handleUpdateClaimStatus(
                          c.id,
                          e.target.value as CashbackClaimRecord['status'],
                        )
                      }
                      className="rounded-lg px-2 py-1 text-[11px] bg-[var(--surface-elevated)] border border-[var(--surface-border)] text-[var(--text-primary)] capitalize cursor-pointer shrink-0 self-start sm:self-center"
                    >
                      <option value="open">open</option>
                      <option value="reviewing">reviewing</option>
                      <option value="resolved">resolved</option>
                      <option value="rejected">rejected</option>
                    </select>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[var(--text-muted)]">No missing-cashback claims yet.</p>
            )}
          </div>

          <div className="card-surface rounded-2xl p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-emerald-500" />
              User Feedback Reports
            </h2>
            {overview && overview.feedbackReports.length > 0 ? (
              <div className="divide-y divide-[var(--surface-border)] text-xs">
                {overview.feedbackReports.map((f) => (
                  <div key={f.id} className="py-2 flex items-center justify-between gap-2">
                    <span className="font-mono text-[var(--text-secondary)] truncate">{f.offer_id}</span>
                    <span className="capitalize font-semibold">{f.vote}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[var(--text-muted)]">No user feedback reports yet.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
