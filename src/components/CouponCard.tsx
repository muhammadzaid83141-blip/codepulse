'use client';

import Link from 'next/link';
import {
  Bookmark,
  Check,
  Clock,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  Loader2,
  ShieldCheck,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useApp } from '@/components/AppProvider';
import {
  calculateCouponDiscount,
  formatExpiry,
  formatINR,
  formatRelativeTime,
  getExpiryStatus,
  isNoMinPurchase,
  maskCode,
} from '@/lib/coupon-utils';
import type { CouponWithMeta } from '@/types/coupon';

export function CouponCard({
  coupon,
  cartValue,
  compact = false,
}: {
  coupon: CouponWithMeta;
  cartValue?: number;
  compact?: boolean;
}) {
  const { user, signInWithGoogle, savedIds, toggleSaved, userVotes, voteCoupon, pushToast } =
    useApp();
  const isSaved = savedIds.includes(coupon.id);
  const [revealed, setRevealed] = useState(false);
  const [copied, setCopied] = useState(false);
  const [tracking, setTracking] = useState(false);
  const [voting, setVoting] = useState(false);
  const [verifiedLabel, setVerifiedLabel] = useState('Checked');
  const [expiryBadge, setExpiryBadge] = useState<{
    status: 'expired' | 'expiring-soon' | 'active';
    label: string;
  }>({ status: 'active', label: `Exp ${formatExpiry(coupon.expiryDate)}` });

  const noMinPurchase = isNoMinPurchase(coupon);
  const isCashbackOffer = Boolean(coupon.cashbackEligible && coupon.trackingUrl);
  const userVote = userVotes[coupon.id];
  const estimatedSaving =
    cartValue && cartValue > 0 && coupon.discountValue > 0
      ? calculateCouponDiscount(coupon, cartValue)
      : null;

  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      setVerifiedLabel(formatRelativeTime(coupon.lastVerifiedAt));
      const status = getExpiryStatus(coupon.expiryDate, Date.now());
      setExpiryBadge({ status: status.status, label: status.label });
    });
    return () => window.cancelAnimationFrame(id);
  }, [coupon.lastVerifiedAt, coupon.expiryDate]);

  const handleCopy = async () => {
    if (coupon.noCodeRequired) return;
    setRevealed(true);
    try {
      await navigator.clipboard.writeText(coupon.code);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = coupon.code;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopied(true);
    pushToast(`Copied ${coupon.code} for ${coupon.platform}`, 'success');
    window.setTimeout(() => setCopied(false), 1800);
  };

  /**
   * Tracked merchant redirect flow ("Get Code" / "Get Cashback"):
   * - For cashback offers, requires sign-in so we can bind a unique sub_id click to the user.
   * - Calls POST /api/clicks, appends sub_id to tracking_url, then opens merchant URL.
   */
  const handleGetOffer = async () => {
    const targetFallback = coupon.trackingUrl || coupon.landingUrl || coupon.sourceUrl || `https://${coupon.domain}`;

    if (isCashbackOffer && !user) {
      pushToast('Please sign in first so your cashback click can be tracked.', 'info');
      await signInWithGoogle();
      return;
    }

    if (!user) {
      window.open(targetFallback, '_blank', 'noopener,noreferrer');
      return;
    }

    setTracking(true);
    try {
      const idToken = await user.getIdToken();
      const res = await fetch('/api/clicks', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          offerId: coupon.id,
          storeId: coupon.storeId,
          fallbackUrl: targetFallback,
        }),
      });
      const data = await res.json();
      const dest = res.ok && data.redirectUrl ? String(data.redirectUrl) : targetFallback;
      window.open(dest, '_blank', 'noopener,noreferrer');
      if (isCashbackOffer && res.ok) {
        pushToast('Click tracked! Cashback starts as pending after merchant confirmation.', 'success');
      }
    } catch {
      window.open(targetFallback, '_blank', 'noopener,noreferrer');
    } finally {
      setTracking(false);
    }
  };

  const handleVote = async (vote: 'worked' | 'expired') => {
    if (voting) return;
    setVoting(true);
    await voteCoupon(coupon.id, vote);
    setVoting(false);
  };

  const termsText =
    coupon.terms || coupon.description || 'Check merchant checkout for complete offer terms.';

  const verificationBadge =
    coupon.verificationStatus === 'network_verified'
      ? coupon.sourceLabel || 'Network Verified'
      : coupon.verificationStatus === 'manually_verified'
        ? 'Manually Verified'
        : coupon.sourceLabel || 'Verified';

  return (
    <article
      className={`card-surface rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-4 transition-all duration-200 hover:border-[var(--surface-border-strong)] ${
        copied ? 'ring-1 ring-emerald-500/40' : ''
      }`}
    >
      {/* Top Header */}
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <Link
            href={`/store/${encodeURIComponent(coupon.domain)}`}
            className="flex items-center gap-3 min-w-0 group/store"
          >
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-mono text-xs font-bold shrink-0 shadow-sm"
              style={{ backgroundColor: coupon.brandColor }}
            >
              {coupon.brandInitials}
            </div>
            <div className="min-w-0">
              <h3 className="font-semibold text-sm text-[var(--text-primary)] group-hover/store:text-emerald-600 dark:group-hover/store:text-emerald-400 transition-colors truncate">
                {coupon.platform}
              </h3>
              <p className="text-[11px] font-mono text-[var(--text-muted)] truncate">
                {coupon.category}
              </p>
            </div>
          </Link>

          <div className="flex items-start gap-1.5 shrink-0">
            <span className="inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 border border-emerald-500/25">
              <ShieldCheck className="w-2.5 h-2.5" />
              {verificationBadge}
            </span>
            <button
              type="button"
              onClick={() => toggleSaved(coupon.id)}
              aria-label={isSaved ? 'Remove bookmark' : 'Save offer'}
              className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                isSaved
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-600 dark:text-emerald-400'
                  : 'border-[var(--surface-border)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`} />
            </button>
          </div>
        </div>

        {/* Title & Terms */}
        <div className="space-y-1.5">
          <div className="flex items-baseline justify-between gap-2">
            <p className="text-base font-semibold tracking-tight text-[var(--text-primary)] leading-snug">
              {coupon.title}
            </p>
            {estimatedSaving !== null && estimatedSaving > 0 && (
              <span className="text-xs font-mono font-semibold text-emerald-600 dark:text-emerald-400 shrink-0 tabular-nums">
                -{formatINR(estimatedSaving)}
              </span>
            )}
          </div>
          {!compact && (
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed line-clamp-3">
              <strong className="font-medium text-[var(--text-primary)]">Terms:</strong> {termsText}
            </p>
          )}
        </div>

        {/* Required Offer Metadata Badges */}
        <div className="flex flex-wrap gap-1.5 text-[11px]">
          <span
            className={`px-2 py-0.5 rounded-md border font-medium tabular-nums ${
              noMinPurchase
                ? 'bg-[var(--surface-elevated)] text-[var(--text-secondary)] border-[var(--surface-border)]'
                : 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25'
            }`}
          >
            {noMinPurchase ? 'No min order' : `Min order ${formatINR(coupon.minOrder)}`}
          </span>

          <span
            className={`px-2 py-0.5 rounded-md font-medium tabular-nums border ${
              expiryBadge.status === 'expired'
                ? 'bg-rose-500/12 text-rose-600 dark:text-rose-400 border-rose-500/25'
                : expiryBadge.status === 'expiring-soon'
                  ? 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/25'
                  : 'bg-[var(--surface-elevated)] text-[var(--text-secondary)] border-[var(--surface-border)]'
            }`}
          >
            {expiryBadge.label}
          </span>

          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[var(--surface-elevated)] border border-[var(--surface-border)] text-[var(--text-muted)]">
            <Clock className="w-3 h-3" />
            Verified {verifiedLabel}
          </span>

          {isCashbackOffer && (
            <span className="px-2 py-0.5 rounded-md bg-sky-500/12 text-sky-700 dark:text-sky-300 border border-sky-500/25 font-medium">
              {coupon.cashbackRate ? `Up to ${coupon.cashbackRate}% pending cashback` : 'Pending cashback tracked'}
            </span>
          )}
        </div>
      </div>

      {/* Action Bar */}
      <div className="space-y-2.5 pt-1">
        {coupon.noCodeRequired ? (
          <div className="flex items-stretch gap-2">
            <div className="flex-1 min-w-0 flex items-center px-3 py-2 rounded-xl border border-dashed border-[var(--surface-border-strong)] bg-[var(--surface-elevated)]">
              <span className="text-xs font-medium text-[var(--text-secondary)] truncate">
                No code needed
              </span>
            </div>
            <button
              type="button"
              disabled={tracking}
              onClick={() => void handleGetOffer()}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 shrink-0 bg-emerald-500 text-zinc-950 hover:bg-emerald-400 transition-colors cursor-pointer min-w-[122px]"
            >
              {tracking ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
              {isCashbackOffer ? 'Get Cashback' : 'Open Deal'}
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row items-stretch gap-2">
            <button
              type="button"
              onClick={() => setRevealed((prev) => !prev)}
              className="flex-1 min-w-0 flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-dashed border-[var(--surface-border-strong)] bg-[var(--surface-elevated)] hover:border-emerald-500/50 transition-colors cursor-pointer"
            >
              <code className="font-mono text-xs sm:text-sm font-semibold tracking-wider text-[var(--text-primary)] truncate">
                {revealed ? coupon.code : maskCode(coupon.code)}
              </code>
              <span className="text-[var(--text-muted)] shrink-0">
                {revealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              </span>
            </button>

            <div className="flex gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => void handleCopy()}
                className={`flex-1 sm:flex-initial px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                  copied
                    ? 'bg-emerald-500 text-zinc-950'
                    : 'bg-zinc-900 dark:bg-zinc-100 text-zinc-50 dark:text-zinc-950 hover:bg-emerald-500 hover:text-zinc-950'
                }`}
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied!' : 'Copy'}
              </button>
              <button
                type="button"
                disabled={tracking}
                onClick={() => void handleGetOffer()}
                className="flex-1 sm:flex-initial px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1 bg-emerald-500 text-zinc-950 hover:bg-emerald-400 cursor-pointer"
              >
                {isCashbackOffer ? 'Get Cashback' : 'Get Code'}
                <ExternalLink className="w-3 h-3" />
              </button>
            </div>
          </div>
        )}

        {/* Worked / Didn't work feedback + Affiliate Disclosure */}
        <div className="pt-2 border-t border-[var(--surface-border)] flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="font-mono text-[var(--text-muted)] tabular-nums">
              {coupon.successRate === null
                ? 'No user feedback yet'
                : `${coupon.successRate}% worked (${coupon.totalVotes})`}
            </span>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                disabled={voting}
                onClick={() => void handleVote('worked')}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium border cursor-pointer ${
                  userVote === 'worked'
                    ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                    : 'border-[var(--surface-border)] text-[var(--text-secondary)] hover:border-emerald-500/40'
                }`}
              >
                <ThumbsUp className="w-3 h-3" />
                Worked
              </button>
              <button
                type="button"
                disabled={voting}
                onClick={() => void handleVote('expired')}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium border cursor-pointer ${
                  userVote === 'expired'
                    ? 'bg-rose-500/15 border-rose-500/40 text-rose-700 dark:text-rose-300'
                    : 'border-[var(--surface-border)] text-[var(--text-secondary)] hover:border-rose-500/40'
                }`}
              >
                <ThumbsDown className="w-3 h-3" />
                Didn&apos;t work
              </button>
            </div>
          </div>

          <p className="text-[10px] text-[var(--text-muted)] leading-snug">
            Affiliate link notice: we may earn a commission at no extra cost to you.{' '}
            <Link href="/affiliate-disclosure" className="underline hover:text-[var(--text-primary)]">
              Affiliate Disclosure
            </Link>
            {isCashbackOffer ? ' · Cashback starts pending, never instant.' : ''}
          </p>
        </div>
      </div>
    </article>
  );
}
