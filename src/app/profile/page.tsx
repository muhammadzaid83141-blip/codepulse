'use client';

import Link from 'next/link';
import { Bookmark, CreditCard, LogIn, LogOut, ShieldCheck, User, Wallet } from 'lucide-react';
import { useApp } from '@/components/AppProvider';

export default function ProfilePage() {
  const { user, signInWithGoogle, signOutUser, wallet, savedIds } = useApp();

  if (!user) {
    return (
      <div className="max-w-lg mx-auto card-surface rounded-2xl p-8 text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-emerald-500/12 border border-emerald-500/25 flex items-center justify-center mx-auto">
          <User className="w-6 h-6 text-emerald-500" />
        </div>
        <div className="space-y-1.5">
          <h1 className="text-xl font-semibold text-[var(--text-primary)]">Sign in to CodePulse</h1>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
            Sign in with Google to track affiliate cashback clicks, view pending/confirmed cashback in your wallet, save cards/UPI, and bookmark verified offers.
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

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <section className="card-surface rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-700 dark:text-emerald-300 font-mono text-lg font-bold shrink-0">
            {(user.displayName || user.email || 'U').slice(0, 1).toUpperCase()}
          </div>
          <div className="min-w-0">
            <h1 className="text-xl font-semibold text-[var(--text-primary)] truncate">
              {user.displayName || 'CodePulse Member'}
            </h1>
            <p className="text-xs font-mono text-[var(--text-muted)] truncate">{user.email}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void signOutUser()}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium border border-[var(--surface-border)] text-[var(--text-secondary)] hover:border-rose-500/40 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer shrink-0"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign Out
        </button>
      </section>

      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Link
          href="/wallet"
          className="card-surface rounded-2xl p-5 space-y-2 hover:border-emerald-500/45 transition-colors"
        >
          <Wallet className="w-5 h-5 text-emerald-500" />
          <p className="text-sm font-semibold text-[var(--text-primary)]">Cashback Wallet</p>
          <p className="text-xs text-[var(--text-secondary)]">
            Pending, confirmed, paid, reversed &amp; missing-cashback claims.
          </p>
        </Link>

        <Link
          href="/wallet#payment-cards"
          className="card-surface rounded-2xl p-5 space-y-2 hover:border-emerald-500/45 transition-colors"
        >
          <CreditCard className="w-5 h-5 text-emerald-500" />
          <p className="text-sm font-semibold text-[var(--text-primary)]">
            Saved Cards &amp; UPI ({wallet.length})
          </p>
          <p className="text-xs text-[var(--text-secondary)]">
            Manage payment instruments used by Wallet Match.
          </p>
        </Link>

        <Link
          href="/saved"
          className="card-surface rounded-2xl p-5 space-y-2 hover:border-emerald-500/45 transition-colors"
        >
          <Bookmark className="w-5 h-5 text-emerald-500" />
          <p className="text-sm font-semibold text-[var(--text-primary)]">
            Saved Offers ({savedIds.length})
          </p>
          <p className="text-xs text-[var(--text-secondary)]">
            Quickly access your bookmarked coupons and deals.
          </p>
        </Link>
      </section>

      <section className="card-surface rounded-2xl p-5 text-xs text-[var(--text-secondary)] space-y-2">
        <div className="flex items-center gap-2 font-semibold text-[var(--text-primary)]">
          <ShieldCheck className="w-4 h-4 text-emerald-500" />
          Privacy &amp; Cashback Policies
        </div>
        <div className="flex flex-wrap gap-4">
          <Link href="/affiliate-disclosure" className="underline hover:text-[var(--text-primary)]">
            Affiliate Disclosure
          </Link>
          <Link href="/cashback-terms" className="underline hover:text-[var(--text-primary)]">
            Cashback Terms
          </Link>
          <Link href="/privacy" className="underline hover:text-[var(--text-primary)]">
            Privacy Policy
          </Link>
          <Link href="/terms" className="underline hover:text-[var(--text-primary)]">
            Terms of Use
          </Link>
          <Link href="/contact" className="underline hover:text-[var(--text-primary)]">
            Contact / Grievance
          </Link>
        </div>
      </section>
    </div>
  );
}
