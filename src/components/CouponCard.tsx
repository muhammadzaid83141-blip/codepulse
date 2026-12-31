'use client';

import Link from 'next/link';
import {
  Bookmark,
  Check,
  Clock,
  Copy,
  CreditCard,
  ExternalLink,
  Eye,
  EyeOff,
  Flame,
  Globe,
  Layers,
  Link2,
  MessageCircle,
  Share2,
  ShieldCheck,
  Tag,
  ThumbsDown,
  ThumbsUp,
  UserCheck,
  Users,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useApp } from '@/components/AppProvider';
import {
  calculateCouponDiscount,
  formatExpiry,
  formatINR,
  formatRelativeTime,
  getExpiryStatus,
  getProductScope,
  isCouponWalletEligible,
  isNoBankRequired,
  isNoMinPurchase,
  maskCode,
} from '@/lib/coupon-utils';
import type { CouponWithMeta } from '@/types/coupon';

const CONFETTI_PIECES = [
  { tx: '-26px', ty: '-22px', rot: '-35deg', color: '#10b981' },
  { tx: '-10px', ty: '-32px', rot: '25deg', color: '#84cc16' },
  { tx: '12px', ty: '-30px', rot: '45deg', color: '#34d399' },
  { tx: '28px', ty: '-18px', rot: '-20deg', color: '#10b981' },
  { tx: '18px', ty: '-8px', rot: '60deg', color: '#a3e635' },
  { tx: '-20px', ty: '-10px', rot: '-50deg', color: '#6ee7b7' },
];

export function CouponCard({
  coupon,
  cartValue,
  compact = false,
}: {
  coupon: CouponWithMeta;
  cartValue?: number;
  compact?: boolean;
}) {
  const { wallet, savedIds, toggleSaved, userVotes, voteCoupon, pushToast } = useApp();
  const isSaved = savedIds.includes(coupon.id);
  const [revealed, setRevealed] = useState(false);
  const [copied, setCopied] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [bursting, setBursting] = useState(false);
  const [voting, setVoting] = useState(false);
  const [verifiedLabel, setVerifiedLabel] = useState('Today');
  const [expiryBadge, setExpiryBadge] = useState<{
    status: 'expired' | 'expiring-soon' | 'active';
    label: string;
  }>({ status: 'active', label: `Exp ${formatExpiry(coupon.expiryDate)}` });

  const isMegaDiscount = coupon.discountType === 'percent' && coupon.discountValue >= 75;
  const isCashbackOffer = coupon.offerKind === 'cashback';
  const productScope = getProductScope(coupon);
  const isSpecificProduct = productScope === 'specific_product';
  const noMinPurchase = isNoMinPurchase(coupon);
  const noBankNeeded = isNoBankRequired(coupon);

  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      setVerifiedLabel(formatRelativeTime(coupon.lastVerifiedAt));
      const status = getExpiryStatus(coupon.expiryDate, Date.now());
      setExpiryBadge({ status: status.status, label: status.label });
    });
    return () => window.cancelAnimationFrame(id);
  }, [coupon.lastVerifiedAt, coupon.expiryDate]);

  const userVote = userVotes[coupon.id];
  const walletEligible = isCouponWalletEligible(coupon, wallet);
  const estimatedSaving =
    cartValue && cartValue > 0 ? calculateCouponDiscount(coupon, cartValue) : null;

  const deepLink = `https://codepulse-deals.cloud.run/store/${encodeURIComponent(coupon.domain)}?code=${encodeURIComponent(coupon.code)}`;
  const shareText = `🔥 ${coupon.platform}: ${coupon.title}\n${
    coupon.noCodeRequired ? 'Offer: No code needed (auto/clipped on official page)' : `Code: ${coupon.code}`
  }${
    isSpecificProduct && coupon.applicableProduct
      ? ` • Only: ${coupon.applicableProduct}`
      : ' • All Products'
  }${noMinPurchase ? ' • No Min Purchase' : ` (Min ${formatINR(coupon.minOrder)})`}${
    coupon.paymentRequirement ? ` • ${coupon.paymentRequirement}` : ' • No Card/Bank Needed'
  }\n${coupon.sourceUrl || deepLink}`;

  const handleCopyDeepLink = async () => {
    try {
      await navigator.clipboard.writeText(deepLink);
    } catch {
      // ignore fallback
    }
    setShareOpen(false);
    pushToast(`Copied deal link for ${coupon.code}`, 'success');
  };

  const handleCopyDealText = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
    } catch {
      // ignore fallback
    }
    setShareOpen(false);
    pushToast(`Copied formatted ${coupon.platform} deal!`, 'success');
  };

  const handleShareClick = async () => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function' && window.innerWidth < 640) {
      try {
        await navigator.share({
          title: `${coupon.platform} — ${coupon.title}`,
          text: shareText,
          url: deepLink,
        });
        return;
      } catch {
        // Fall through to popover
      }
    }
    setShareOpen((prev) => !prev);
  };

  const successRate = coupon.successRate;
  const isNeutral = successRate === null;

  const meterColor = isNeutral
    ? 'bg-zinc-500'
    : successRate >= 85
      ? 'bg-emerald-500'
      : successRate >= 65
        ? 'bg-lime-500'
        : 'bg-amber-500';

  const scoreTextColor = isNeutral
    ? 'text-[var(--text-secondary)]'
    : successRate >= 85
      ? 'text-emerald-600 dark:text-emerald-400'
      : successRate >= 65
        ? 'text-lime-700 dark:text-lime-400'
        : 'text-amber-600 dark:text-amber-400';

  const handleCopy = async () => {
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

  const handleVote = async (vote: 'worked' | 'expired') => {
    if (voting) return;
    setVoting(true);
    const result = await voteCoupon(coupon.id, vote);
    if (result && vote === 'worked') {
      setBursting(true);
      window.setTimeout(() => setBursting(false), 700);
    }
    setVoting(false);
  };

  return (
    <article
      className={`card-surface rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-4 transition-all duration-200 hover:border-[var(--surface-border-strong)] group ${
        copied ? 'ring-1 ring-emerald-500/40' : ''
      } ${bursting ? 'animate-pulse-emerald' : ''}`}
    >
      {/* Top Header */}
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <Link
            href={`/store/${encodeURIComponent(coupon.domain)}`}
            className="flex items-center gap-3 min-w-0 group/store"
          >
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-mono text-xs font-bold shrink-0 shadow-sm group-hover/store:scale-105 transition-transform"
              style={{ backgroundColor: coupon.brandColor }}
            >
              {coupon.brandInitials}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <h3 className="font-semibold text-sm text-[var(--text-primary)] group-hover/store:text-emerald-600 dark:group-hover/store:text-emerald-400 transition-colors truncate">
                  {coupon.platform}
                </h3>
                <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-[var(--surface-elevated)] text-[var(--text-secondary)] border border-[var(--surface-border)]">
                  {coupon.category}
                </span>
              </div>
              <p className="text-[11px] font-mono text-[var(--text-muted)] truncate">
                {coupon.domain}
              </p>
            </div>
          </Link>

          <div className="flex items-start gap-1.5 shrink-0">
            <div className="flex flex-col items-end gap-1">
              {coupon.source === 'community' ? (
                <span className="inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full bg-amber-500/12 text-amber-700 dark:text-amber-300 border border-amber-500/25">
                  <Users className="w-2.5 h-2.5" />
                  Community
                </span>
              ) : coupon.totalVotes >= 3 && (coupon.successRate ?? 0) >= 70 ? (
                <span className="inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 border border-emerald-500/25">
                  <ShieldCheck className="w-2.5 h-2.5" />
                  User Verified
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full bg-sky-500/12 text-sky-700 dark:text-sky-300 border border-sky-500/25 max-w-[130px] truncate">
                  {coupon.sourceLabel || 'Public Source'}
                </span>
              )}
              {coupon.stackable && (
                <span
                  title={coupon.stackingNote || 'Can be combined with bank or cashback offers'}
                  className="inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full bg-lime-500/12 text-lime-700 dark:text-lime-400 border border-lime-500/25"
                >
                  <Layers className="w-2.5 h-2.5" />
                  Stackable
                </span>
              )}
            </div>
            <div className="relative flex items-center gap-1">
              <button
                type="button"
                onClick={() => void handleShareClick()}
                aria-label="Share deal"
                title="Share deal"
                className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                  shareOpen
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-600 dark:text-emerald-400'
                    : 'border-[var(--surface-border)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-[var(--surface-border-strong)]'
                }`}
              >
                <Share2 className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => toggleSaved(coupon.id)}
                aria-label={isSaved ? 'Remove bookmark' : 'Save coupon'}
                aria-pressed={isSaved}
                title={isSaved ? 'Remove from Saved' : 'Save code'}
                className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                  isSaved
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-600 dark:text-emerald-400'
                    : 'border-[var(--surface-border)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-[var(--surface-border-strong)]'
                }`}
              >
                <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`} />
              </button>

              {shareOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-9 z-30 w-44 rounded-xl card-surface shadow-xl p-1.5 space-y-0.5 text-xs animate-fade-up"
                >
                  <a
                    role="menuitem"
                    href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setShareOpen(false)}
                    className="flex items-center gap-2 px-2.5 py-2 rounded-lg text-[var(--text-primary)] hover:bg-emerald-500/12 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    WhatsApp
                  </a>
                  <button
                    role="menuitem"
                    type="button"
                    onClick={() => void handleCopyDeepLink()}
                    className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-[var(--text-primary)] hover:bg-[var(--surface-elevated)] transition-colors cursor-pointer text-left"
                  >
                    <Link2 className="w-3.5 h-3.5" />
                    Copy Deep Link
                  </button>
                  <button
                    role="menuitem"
                    type="button"
                    onClick={() => void handleCopyDealText()}
                    className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-[var(--text-primary)] hover:bg-[var(--surface-elevated)] transition-colors cursor-pointer text-left"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    Copy Deal Text
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Discount Headline */}
        <div className="space-y-1">
          <div className="flex items-baseline justify-between gap-2">
            <p className="text-base sm:text-[17px] font-semibold tracking-tight text-[var(--text-primary)] leading-snug">
              {coupon.title}
            </p>
            {estimatedSaving !== null && estimatedSaving > 0 && (
              <span className="text-xs font-mono font-semibold text-emerald-600 dark:text-emerald-400 shrink-0 tabular-nums">
                -{formatINR(estimatedSaving)}
              </span>
            )}
          </div>
          {!compact && (
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed line-clamp-2">
              {coupon.description}
            </p>
          )}
        </div>

        {/* Explicit Conditions */}
        <div className="flex flex-wrap gap-1.5">
          {isMegaDiscount && (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
              <Flame className="w-3 h-3" />
              {coupon.discountValue}% OFF
            </span>
          )}
          {isCashbackOffer && (
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-lime-500/12 text-lime-700 dark:text-lime-300 border border-lime-500/30">
              Cashback
            </span>
          )}
          {isSpecificProduct ? (
            <span
              title={`Applicable only on: ${coupon.applicableProduct || 'Selected products'}`}
              className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md bg-violet-500/12 text-violet-700 dark:text-violet-300 border border-violet-500/30"
            >
              <Tag className="w-3 h-3 shrink-0" />
              <span className="truncate max-w-[180px]">
                Only: {coupon.applicableProduct || 'Selected product'}
              </span>
            </span>
          ) : (
            <span
              title="Valid on every product across the store"
              className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-md bg-sky-500/10 text-sky-700 dark:text-sky-300 border border-sky-500/25"
            >
              <Globe className="w-3 h-3 shrink-0" />
              All Products
            </span>
          )}
          <span
            className={`text-[11px] font-medium px-2 py-0.5 rounded-md border tabular-nums ${
              noMinPurchase
                ? 'bg-teal-500/12 text-teal-700 dark:text-teal-300 border-teal-500/30 font-semibold'
                : 'bg-[var(--surface-elevated)] text-[var(--text-secondary)] border-[var(--surface-border)]'
            }`}
          >
            {noMinPurchase ? 'No Min Purchase' : `Min order ${formatINR(coupon.minOrder)}`}
          </span>

          {coupon.paymentRequirement ? (
            <span
              className={`inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-md border ${
                walletEligible
                  ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25'
                  : 'bg-[var(--surface-elevated)] text-[var(--text-muted)] border-[var(--surface-border)]'
              }`}
            >
              <CreditCard className="w-3 h-3" />
              {coupon.paymentRequirement}
              {walletEligible && <span className="sr-only">(in your wallet)</span>}
            </span>
          ) : (
            <span
              className={`text-[11px] font-medium px-2 py-0.5 rounded-md border ${
                noBankNeeded
                  ? 'bg-teal-500/10 text-teal-700 dark:text-teal-300 border-teal-500/25'
                  : 'bg-[var(--surface-elevated)] text-[var(--text-secondary)] border-[var(--surface-border)]'
              }`}
            >
              No Card / Bank Needed
            </span>
          )}

          {coupon.newUserOnly && (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-md bg-sky-500/10 text-sky-700 dark:text-sky-300 border border-sky-500/20">
              <UserCheck className="w-3 h-3" />
              New Users Only
            </span>
          )}

          <span
            className={`text-[11px] px-2 py-0.5 rounded-md font-medium tabular-nums ${
              expiryBadge.status === 'expired'
                ? 'bg-rose-500/12 text-rose-600 dark:text-rose-400 border border-rose-500/25'
                : expiryBadge.status === 'expiring-soon'
                  ? 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border border-amber-500/25'
                  : 'text-[var(--text-muted)] px-1.5'
            }`}
          >
            {expiryBadge.label}
          </span>
        </div>

        {!compact && coupon.stackable && coupon.stackingNote && (
          <p className="text-[11px] text-emerald-700/90 dark:text-emerald-400/90 flex items-center gap-1.5">
            <Layers className="w-3 h-3 shrink-0" />
            <span>{coupon.stackingNote}</span>
          </p>
        )}
      </div>

      {/* Bottom Code Bar + Live Verification Meter */}
      <div className="space-y-3 pt-1">
        {/* Masked / Revealable Code + Copy Morph (or Direct Official Offer for no-code deals) */}
        {coupon.noCodeRequired ? (
          <div className="flex items-stretch gap-2">
            <div className="flex-1 min-w-0 flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-dashed border-sky-500/35 bg-sky-500/8">
              <span className="text-xs font-medium text-sky-700 dark:text-sky-300 truncate">
                No code needed · Auto / clipped offer
              </span>
            </div>
            <a
              href={coupon.sourceUrl || `https://${coupon.domain}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 shrink-0 bg-emerald-500 text-zinc-950 hover:bg-emerald-400 transition-colors min-w-[116px]"
            >
              Open Offer
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        ) : (
          <div className="flex items-stretch gap-2">
            <button
              type="button"
              onClick={() => setRevealed((prev) => !prev)}
              className="flex-1 min-w-0 flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-dashed border-[var(--surface-border-strong)] bg-[var(--surface-elevated)] hover:border-emerald-500/50 transition-colors cursor-pointer"
              title={revealed ? 'Hide code' : 'Reveal code'}
            >
              <code className="font-mono text-xs sm:text-sm font-semibold tracking-wider text-[var(--text-primary)] truncate">
                {revealed ? coupon.code : maskCode(coupon.code)}
              </code>
              <span className="text-[var(--text-muted)] shrink-0">
                {revealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              </span>
            </button>

            <button
              type="button"
              onClick={handleCopy}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 shrink-0 transition-all duration-200 cursor-pointer min-w-[108px] ${
                copied
                  ? 'bg-emerald-500 text-zinc-950 animate-pulse-emerald'
                  : 'bg-zinc-900 dark:bg-zinc-100 text-zinc-50 dark:text-zinc-950 hover:bg-emerald-500 dark:hover:bg-emerald-400 hover:text-zinc-950'
              }`}
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 stroke-[2.75]" />
                  Copied!
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  Copy Code
                </>
              )}
            </button>
          </div>
        )}

        {/* Live Verification Meter */}
        <div className="pt-2.5 border-t border-[var(--surface-border)] space-y-2">
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className={`font-mono font-semibold tabular-nums ${scoreTextColor}`}>
                {isNeutral ? 'No user votes yet' : `${successRate}% worked`}
              </span>
              {!isNeutral && (
                <span className="text-[var(--text-muted)] tabular-nums">
                  ({coupon.totalVotes})
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {coupon.sourceUrl && !coupon.noCodeRequired && (
                <a
                  href={coupon.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-0.5 text-sky-600 dark:text-sky-400 hover:underline font-medium"
                  title="Check offer source / terms"
                >
                  Source
                  <ExternalLink className="w-2.5 h-2.5" />
                </a>
              )}
              <span className="inline-flex items-center gap-1 text-[var(--text-muted)]">
                <Clock className="w-3 h-3" />
                {verifiedLabel}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="flex-1 h-1.5 rounded-full bg-[var(--surface-elevated)] overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${meterColor}`}
                style={{ width: `${isNeutral ? 50 : Math.max(4, successRate)}%` }}
              />
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <div className="relative">
                <button
                  type="button"
                  disabled={voting}
                  onClick={() => void handleVote('worked')}
                  aria-label="Mark code as worked"
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium border transition-colors cursor-pointer ${
                    userVote === 'worked'
                      ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                      : 'border-[var(--surface-border)] text-[var(--text-secondary)] hover:border-emerald-500/40 hover:text-emerald-600 dark:hover:text-emerald-400'
                  }`}
                >
                  <ThumbsUp className="w-3 h-3" />
                  <span>Worked</span>
                </button>
                {bursting && (
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    {CONFETTI_PIECES.map((piece, idx) => (
                      <span
                        key={idx}
                        className="confetti-dot"
                        style={
                          {
                            backgroundColor: piece.color,
                            '--tx': piece.tx,
                            '--ty': piece.ty,
                            '--rot': piece.rot,
                          } as React.CSSProperties
                        }
                      />
                    ))}
                  </div>
                )}
              </div>

              <button
                type="button"
                disabled={voting}
                onClick={() => void handleVote('expired')}
                aria-label="Report code as expired"
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium border transition-colors cursor-pointer ${
                  userVote === 'expired'
                    ? 'bg-rose-500/15 border-rose-500/40 text-rose-700 dark:text-rose-300'
                    : 'border-[var(--surface-border)] text-[var(--text-secondary)] hover:border-rose-500/40 hover:text-rose-600 dark:hover:text-rose-400'
                }`}
              >
                <ThumbsDown className="w-3 h-3" />
                <span>Expired</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
