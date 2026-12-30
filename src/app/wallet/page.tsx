'use client';

import Link from 'next/link';
import {
  ArrowRight,
  Check,
  CreditCard,
  Smartphone,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useMemo } from 'react';
import { useApp } from '@/components/AppProvider';
import { CouponCard } from '@/components/CouponCard';
import { DEFAULT_WALLET_IDS, PAYMENT_INSTRUMENTS } from '@/data/coupons';
import { isCouponWalletEligible } from '@/lib/coupon-utils';
import type { PaymentInstrumentId } from '@/types/coupon';

export default function WalletPage() {
  const {
    coupons,
    wallet,
    toggleWalletItem,
    setWalletItems,
    setMatchWalletOnly,
  } = useApp();

  const cards = PAYMENT_INSTRUMENTS.filter((p) => p.kind === 'card');
  const upis = PAYMENT_INSTRUMENTS.filter((p) => p.kind === 'upi');

  const offerCountByInstrument = useMemo(() => {
    const map: Record<string, number> = {};
    for (const inst of PAYMENT_INSTRUMENTS) {
      map[inst.id] = coupons.filter((c) => c.paymentRequirement === inst.id).length;
    }
    return map;
  }, [coupons]);

  const matchedCoupons = useMemo(
    () => coupons.filter((c) => isCouponWalletEligible(c, wallet)),
    [coupons, wallet],
  );

  const bankOnlyMatched = useMemo(
    () => matchedCoupons.filter((c) => c.paymentRequirement !== null),
    [matchedCoupons],
  );

  const universalCount = useMemo(
    () => coupons.filter((c) => c.paymentRequirement === null).length,
    [coupons],
  );

  const renderTile = (inst: (typeof PAYMENT_INSTRUMENTS)[number]) => {
    const active = wallet.includes(inst.id);
    const unlockedCount = offerCountByInstrument[inst.id] ?? 0;

    return (
      <button
        key={inst.id}
        type="button"
        onClick={() => toggleWalletItem(inst.id)}
        aria-pressed={active}
        className={`text-left rounded-2xl p-4 border transition-all duration-150 cursor-pointer flex flex-col justify-between gap-3 ${
          active
            ? 'bg-emerald-500/10 border-emerald-500/45 shadow-sm'
            : 'card-surface hover:border-[var(--surface-border-strong)]'
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span
              className="w-9 h-9 rounded-xl flex items-center justify-center text-white font-mono text-[11px] font-bold shrink-0"
              style={{ backgroundColor: inst.accent }}
            >
              {inst.shortLabel.slice(0, 2).toUpperCase()}
            </span>
            <div>
              <p className="font-semibold text-sm text-[var(--text-primary)]">{inst.label}</p>
              <p className="text-[11px] text-[var(--text-muted)]">{inst.issuer}</p>
            </div>
          </div>

          <span
            className={`w-5 h-5 rounded-full flex items-center justify-center border transition-colors shrink-0 ${
              active
                ? 'bg-emerald-500 border-emerald-500 text-zinc-950'
                : 'border-[var(--surface-border-strong)] text-transparent'
            }`}
          >
            <Check className="w-3 h-3 stroke-[3]" />
          </span>
        </div>

        <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
          {inst.typicalPerk}
        </p>

        <div className="flex items-center justify-between text-[11px] pt-2 border-t border-[var(--surface-border)]">
          <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
            {unlockedCount} exclusive {unlockedCount === 1 ? 'offer' : 'offers'}
          </span>
          <span className={active ? 'text-emerald-700 dark:text-emerald-300 font-medium' : 'text-[var(--text-muted)]'}>
            {active ? 'Saved' : 'Tap to add'}
          </span>
        </div>
      </button>
    );
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--text-primary)]">
            My Cards & UPI Wallet
          </h1>
          <p className="text-sm text-[var(--text-secondary)] max-w-2xl">
            Save the cards and UPI apps you hold once (persisted locally in your browser). CodePulse automatically hides every bank offer you don&apos;t qualify for.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setWalletItems([...DEFAULT_WALLET_IDS] as PaymentInstrumentId[])}
            className="px-3 py-1.5 rounded-lg text-xs font-medium card-surface text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            Reset Starter Pack
          </button>
          <button
            type="button"
            onClick={() => setWalletItems(PAYMENT_INSTRUMENTS.map((p) => p.id))}
            className="px-3 py-1.5 rounded-lg text-xs font-medium card-surface text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            Select All
          </button>
          <button
            type="button"
            onClick={() => setWalletItems([])}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium card-surface text-rose-600 dark:text-rose-400 hover:border-rose-500/40 cursor-pointer"
          >
            <Trash2 className="w-3 h-3" />
            Clear
          </button>
        </div>
      </section>

      {/* Summary Banner */}
      <section className="card-surface rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4 flex-wrap">
          <div>
            <p className="text-xs text-[var(--text-muted)]">Saved Instruments</p>
            <p className="text-2xl font-mono font-semibold text-[var(--text-primary)] tabular-nums">
              {wallet.length}
              <span className="text-sm font-normal text-[var(--text-muted)]">
                /{PAYMENT_INSTRUMENTS.length}
              </span>
            </p>
          </div>
          <div className="w-px h-9 bg-[var(--surface-border)] hidden sm:block" />
          <div>
            <p className="text-xs text-[var(--text-muted)]">Total Eligible Offers</p>
            <p className="text-2xl font-mono font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
              {matchedCoupons.length}
              <span className="text-xs font-sans font-normal text-[var(--text-muted)] ml-1.5">
                ({universalCount} universal + {bankOnlyMatched.length} card/UPI)
              </span>
            </p>
          </div>
        </div>

        <Link
          href="/"
          onClick={() => setMatchWalletOnly(true)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-xs font-semibold transition-colors shrink-0"
        >
          <Sparkles className="w-3.5 h-3.5" />
          View Only My Eligible Codes
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </section>

      {/* Cards Section */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <CreditCard className="w-4 h-4 text-emerald-500" />
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            Credit & Debit Cards
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {cards.map(renderTile)}
        </div>
      </section>

      {/* UPI & Wallets Section */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <Smartphone className="w-4 h-4 text-emerald-500" />
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            UPI Apps & Wallets
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {upis.map(renderTile)}
        </div>
      </section>

      {/* Unlocked Exclusive Offers Preview */}
      <section className="space-y-3 pt-2">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            Top Card & UPI Offers You Qualify For
          </h2>
          <span className="text-xs font-mono text-[var(--text-muted)] tabular-nums">
            {bankOnlyMatched.length} unlocked
          </span>
        </div>

        {bankOnlyMatched.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {bankOnlyMatched.slice(0, 6).map((c) => (
              <CouponCard key={c.id} coupon={c} compact />
            ))}
          </div>
        ) : (
          <div className="card-surface rounded-2xl p-8 text-center text-sm text-[var(--text-secondary)]">
            Toggle any card or UPI app above to instantly unlock matching bank offers.
          </div>
        )}
      </section>
    </div>
  );
}
