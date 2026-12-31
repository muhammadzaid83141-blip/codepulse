'use client';

import Link from 'next/link';
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  CreditCard,
  Loader2,
  LogIn,
  Smartphone,
  Sparkles,
  Trash2,
  Wallet,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useApp } from '@/components/AppProvider';
import { DEFAULT_WALLET_IDS, PAYMENT_INSTRUMENTS } from '@/data/coupons';
import { formatINR } from '@/lib/coupon-utils';
import type { CashbackClaimRecord, TransactionRecord } from '@/types/affiliate';
import type { PaymentInstrumentId } from '@/types/coupon';

interface WalletSummaryResponse {
  ok: boolean;
  totals: {
    pending: number;
    confirmed: number;
    paid: number;
    reversed: number;
  };
  clickCount: number;
  transactions: TransactionRecord[];
  claims: CashbackClaimRecord[];
  minimumPayoutInr: number;
}

const STATUS_BADGE: Record<string, string> = {
  pending: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
  confirmed: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
  paid: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30',
  reversed: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30',
};

export default function WalletPage() {
  const {
    user,
    signInWithGoogle,
    coupons,
    wallet,
    toggleWalletItem,
    setWalletItems,
    setMatchWalletOnly,
    pushToast,
  } = useApp();

  const [summary, setSummary] = useState<WalletSummaryResponse | null>(null);
  const [loadingWallet, setLoadingWallet] = useState(false);

  // Missing-cashback claim form
  const [storeName, setStoreName] = useState('');
  const [orderId, setOrderId] = useState('');
  const [orderDate, setOrderDate] = useState('');
  const [orderAmount, setOrderAmount] = useState('');
  const [note, setNote] = useState('');
  const [claimBusy, setClaimBusy] = useState(false);
  const [claimError, setClaimError] = useState<string | null>(null);
  const [claimSuccess, setClaimSuccess] = useState(false);

  const loadCashbackWallet = useCallback(async () => {
    if (!user) {
      setSummary(null);
      return;
    }
    setLoadingWallet(true);
    try {
      const idToken = await user.getIdToken();
      const res = await fetch('/api/wallet', {
        headers: { Authorization: `Bearer ${idToken}` },
        cache: 'no-store',
      });
      if (res.ok) {
        setSummary((await res.json()) as WalletSummaryResponse);
      }
    } catch {
      // ignore transient errors
    } finally {
      setLoadingWallet(false);
    }
  }, [user]);

  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      void loadCashbackWallet();
    });
    return () => window.cancelAnimationFrame(id);
  }, [loadCashbackWallet]);

  const handleClaimSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setClaimError(null);
    setClaimSuccess(false);
    if (!user) {
      await signInWithGoogle();
      return;
    }
    if (!storeName.trim() || !orderId.trim() || !orderDate.trim() || Number(orderAmount) <= 0) {
      setClaimError('Please enter store name, order ID, order date, and a positive order amount.');
      return;
    }

    setClaimBusy(true);
    try {
      const idToken = await user.getIdToken();
      const res = await fetch('/api/claims', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          storeName: storeName.trim(),
          orderId: orderId.trim(),
          orderDate: orderDate.trim(),
          orderAmount: Number(orderAmount),
          note: note.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setClaimError(data.error || 'Could not submit missing-cashback claim.');
        return;
      }
      setClaimSuccess(true);
      setStoreName('');
      setOrderId('');
      setOrderDate('');
      setOrderAmount('');
      setNote('');
      pushToast('Missing-cashback claim submitted for review.', 'success');
      await loadCashbackWallet();
    } catch {
      setClaimError('Network error while submitting claim.');
    } finally {
      setClaimBusy(false);
    }
  };

  const cards = PAYMENT_INSTRUMENTS.filter((p) => p.kind === 'card');
  const upis = PAYMENT_INSTRUMENTS.filter((p) => p.kind === 'upi');
  const offerCountByInstrument = useMemo(() => {
    const map: Record<string, number> = {};
    for (const inst of PAYMENT_INSTRUMENTS) {
      map[inst.id] = coupons.filter((c) => c.paymentRequirement === inst.id).length;
    }
    return map;
  }, [coupons]);

  const renderTile = (inst: (typeof PAYMENT_INSTRUMENTS)[number]) => {
    const active = wallet.includes(inst.id);
    const unlockedCount = offerCountByInstrument[inst.id] ?? 0;
    return (
      <button
        key={inst.id}
        type="button"
        onClick={() => toggleWalletItem(inst.id)}
        aria-pressed={active}
        className={`text-left rounded-2xl p-4 border transition-all cursor-pointer flex flex-col justify-between gap-2.5 ${
          active
            ? 'bg-emerald-500/10 border-emerald-500/45 shadow-sm'
            : 'card-surface hover:border-[var(--surface-border-strong)]'
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className="w-9 h-9 rounded-xl flex items-center justify-center text-white font-mono text-[11px] font-bold shrink-0"
              style={{ backgroundColor: inst.accent }}
            >
              {inst.shortLabel.slice(0, 2).toUpperCase()}
            </span>
            <div className="min-w-0">
              <p className="font-semibold text-sm text-[var(--text-primary)] truncate">{inst.label}</p>
              <p className="text-[11px] text-[var(--text-muted)]">{inst.issuer}</p>
            </div>
          </div>
          <span
            className={`w-5 h-5 rounded-full flex items-center justify-center border shrink-0 ${
              active
                ? 'bg-emerald-500 border-emerald-500 text-zinc-950'
                : 'border-[var(--surface-border-strong)] text-transparent'
            }`}
          >
            <Check className="w-3 h-3 stroke-[3]" />
          </span>
        </div>
        <div className="text-[11px] text-[var(--text-muted)] font-mono tabular-nums">
          {unlockedCount} matching live {unlockedCount === 1 ? 'offer' : 'offers'}
        </div>
      </button>
    );
  };

  return (
    <div className="space-y-10">
      {/* Cashback Wallet Section */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--text-primary)] flex items-center gap-2.5">
              <Wallet className="w-6 h-6 text-emerald-500" />
              Cashback Wallet
            </h1>
            <p className="text-sm text-[var(--text-secondary)]">
              Cashback states are strictly <strong>pending</strong>, <strong>confirmed</strong>, <strong>paid</strong>, or <strong>reversed</strong> — never instant.
            </p>
          </div>
          <Link href="/cashback-terms" className="text-xs text-emerald-600 dark:text-emerald-400 underline shrink-0">
            Cashback Terms →
          </Link>
        </div>

        {!user ? (
          <div className="card-surface rounded-2xl p-8 text-center space-y-3">
            <p className="text-sm font-medium text-[var(--text-primary)]">
              Sign in to track clicks, view cashback balances, and submit missing-cashback claims.
            </p>
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-sm font-semibold cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              Sign in with Google
            </button>
          </div>
        ) : (
          <>
            {/* Status KPIs */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {[
                { label: 'Pending Cashback', value: summary?.totals.pending ?? 0, tone: 'text-amber-600 dark:text-amber-400' },
                { label: 'Confirmed Cashback', value: summary?.totals.confirmed ?? 0, tone: 'text-emerald-600 dark:text-emerald-400' },
                { label: 'Paid', value: summary?.totals.paid ?? 0, tone: 'text-sky-600 dark:text-sky-400' },
                { label: 'Reversed', value: summary?.totals.reversed ?? 0, tone: 'text-rose-600 dark:text-rose-400' },
              ].map((kpi) => (
                <div key={kpi.label} className="card-surface rounded-2xl p-4 space-y-1">
                  <p className="text-[11px] text-[var(--text-muted)]">{kpi.label}</p>
                  <p className={`text-2xl font-mono font-bold tabular-nums ${kpi.tone}`}>
                    {loadingWallet ? '...' : formatINR(kpi.value)}
                  </p>
                </div>
              ))}
            </div>

            {/* Minimum Payout Note */}
            <div className="rounded-xl p-3.5 bg-[var(--surface-elevated)] border border-[var(--surface-border)] text-xs text-[var(--text-secondary)]">
              <strong className="text-[var(--text-primary)]">Minimum payout:</strong>{' '}
              {formatINR(summary?.minimumPayoutInr ?? 250)} in <strong>confirmed</strong> cashback. Tracked clicks recorded:{' '}
              <span className="font-mono font-semibold text-[var(--text-primary)]">
                {summary?.clickCount ?? 0}
              </span>
              . Pending cashback updates to confirmed, paid, or reversed only after the merchant &amp; affiliate network validate the order.
            </div>

            {/* Transaction History */}
            <div className="card-surface rounded-2xl p-5 space-y-3">
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                Transaction History
              </h2>
              {summary && summary.transactions.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left min-w-[540px]">
                    <thead className="text-[var(--text-muted)] border-b border-[var(--surface-border)]">
                      <tr>
                        <th className="py-2 pr-3 font-medium">Date</th>
                        <th className="py-2 pr-3 font-medium">Store / Network</th>
                        <th className="py-2 pr-3 font-medium">Transaction ID</th>
                        <th className="py-2 pr-3 font-medium text-right">Order</th>
                        <th className="py-2 pr-3 font-medium text-right">Cashback</th>
                        <th className="py-2 font-medium text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--surface-border)] font-mono">
                      {summary.transactions.map((t) => (
                        <tr key={t.id}>
                          <td className="py-2.5 pr-3 text-[var(--text-secondary)]">
                            {t.created_at.slice(0, 10)}
                          </td>
                          <td className="py-2.5 pr-3 font-sans text-[var(--text-primary)]">
                            {t.store_name || t.network}
                          </td>
                          <td className="py-2.5 pr-3 text-[var(--text-muted)]">
                            {t.network_transaction_id}
                          </td>
                          <td className="py-2.5 pr-3 text-right tabular-nums">
                            {formatINR(t.sale_amount)}
                          </td>
                          <td className="py-2.5 pr-3 text-right font-semibold tabular-nums">
                            {formatINR(t.user_cashback)}
                          </td>
                          <td className="py-2.5 text-right font-sans">
                            <span
                              className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold border capitalize ${
                                STATUS_BADGE[t.status] || ''
                              }`}
                            >
                              {t.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-xs text-[var(--text-muted)] py-4 text-center">
                  No cashback transactions tracked yet. Transactions appear after an affiliate postback is received.
                </p>
              )}
            </div>

            {/* Missing Cashback Claim Form */}
            <form onSubmit={handleClaimSubmit} className="card-surface rounded-2xl p-5 space-y-4">
              <div className="space-y-1">
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                  Missing Cashback Claim Form
                </h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  Completed a purchase via a tracked link and don&apos;t see it as pending after 72 hours? Submit the order details below.
                </p>
              </div>

              {claimError && (
                <div className="rounded-xl p-3 bg-rose-500/10 border border-rose-500/25 text-rose-600 dark:text-rose-300 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  {claimError}
                </div>
              )}
              {claimSuccess && (
                <div className="rounded-xl p-3 bg-emerald-500/10 border border-emerald-500/25 text-emerald-700 dark:text-emerald-300 text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  Claim recorded! Check status below as our team verifies with the affiliate network.
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <input
                  type="text"
                  required
                  value={storeName}
                  onChange={(e) => setStoreName(e.target.value)}
                  placeholder="Store name"
                  className="rounded-xl px-3 py-2 text-xs bg-[var(--surface-elevated)] border border-[var(--surface-border)] text-[var(--text-primary)] focus:outline-none focus:border-emerald-500/60"
                />
                <input
                  type="text"
                  required
                  value={orderId}
                  onChange={(e) => setOrderId(e.target.value)}
                  placeholder="Order ID"
                  className="rounded-xl px-3 py-2 text-xs bg-[var(--surface-elevated)] border border-[var(--surface-border)] text-[var(--text-primary)] focus:outline-none focus:border-emerald-500/60"
                />
                <input
                  type="date"
                  required
                  value={orderDate}
                  onChange={(e) => setOrderDate(e.target.value)}
                  className="rounded-xl px-3 py-2 text-xs bg-[var(--surface-elevated)] border border-[var(--surface-border)] text-[var(--text-primary)] focus:outline-none focus:border-emerald-500/60"
                />
                <input
                  type="number"
                  required
                  min="1"
                  value={orderAmount}
                  onChange={(e) => setOrderAmount(e.target.value)}
                  placeholder="Order amount (₹)"
                  className="rounded-xl px-3 py-2 text-xs bg-[var(--surface-elevated)] border border-[var(--surface-border)] text-[var(--text-primary)] focus:outline-none focus:border-emerald-500/60"
                />
              </div>
              <textarea
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Optional note (coupon used, payment method, etc.)"
                className="w-full rounded-xl px-3 py-2 text-xs bg-[var(--surface-elevated)] border border-[var(--surface-border)] text-[var(--text-primary)] focus:outline-none focus:border-emerald-500/60"
              />
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={claimBusy}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-xs font-semibold cursor-pointer disabled:opacity-60"
                >
                  {claimBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
                  Submit Claim
                </button>
              </div>

              {summary && summary.claims.length > 0 && (
                <div className="pt-3 border-t border-[var(--surface-border)] space-y-2">
                  <p className="text-xs font-medium text-[var(--text-secondary)]">Your Submitted Claims</p>
                  <div className="space-y-1.5 text-xs">
                    {summary.claims.map((c) => (
                      <div
                        key={c.id}
                        className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[var(--surface-elevated)] border border-[var(--surface-border)]"
                      >
                        <div className="min-w-0 truncate">
                          <strong className="text-[var(--text-primary)]">{c.store_name}</strong> · #{c.order_id} · {formatINR(c.order_amount)}
                        </div>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-medium border border-[var(--surface-border)] capitalize shrink-0">
                          {c.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </form>
          </>
        )}
      </section>

      {/* Saved Cards & UPI Matcher */}
      <section id="payment-cards" className="space-y-5 pt-4 border-t border-[var(--surface-border)]">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
              Saved Cards &amp; UPI Filter
            </h2>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
              Select the payment methods you hold to filter offers across the site.
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setWalletItems([...DEFAULT_WALLET_IDS] as PaymentInstrumentId[])}
              className="px-3 py-1.5 rounded-lg text-xs font-medium card-surface text-[var(--text-secondary)] cursor-pointer"
            >
              Reset Starter
            </button>
            <button
              type="button"
              onClick={() => setWalletItems(PAYMENT_INSTRUMENTS.map((p) => p.id))}
              className="px-3 py-1.5 rounded-lg text-xs font-medium card-surface text-[var(--text-secondary)] cursor-pointer"
            >
              Select All
            </button>
            <button
              type="button"
              onClick={() => setWalletItems([])}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium card-surface text-rose-600 dark:text-rose-400 cursor-pointer"
            >
              <Trash2 className="w-3 h-3" />
              Clear
            </button>
            <Link
              href="/"
              onClick={() => setMatchWalletOnly(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500 text-zinc-950 text-xs font-semibold"
            >
              <Sparkles className="w-3 h-3" />
              Filter Feed
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        </div>

        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-emerald-500" />
            Credit &amp; Debit Cards
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {cards.map(renderTile)}
          </div>
        </div>

        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
            <Smartphone className="w-4 h-4 text-emerald-500" />
            UPI Apps &amp; Wallets
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {upis.map(renderTile)}
          </div>
        </div>
      </section>
    </div>
  );
}
