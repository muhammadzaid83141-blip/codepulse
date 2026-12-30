'use client';

import { AlertCircle, CheckCircle2, Loader2, Send } from 'lucide-react';
import { useState } from 'react';
import { useApp } from '@/components/AppProvider';
import { CATEGORIES, PAYMENT_INSTRUMENTS, PLATFORM_DIRECTORY } from '@/data/coupons';
import type { CouponCategory, OfferKind, PaymentInstrumentId } from '@/types/coupon';

const DEFAULT_EXPIRY = '2027-02-28';

export function SubmitCouponForm({
  onSuccess,
  compact = false,
}: {
  onSuccess?: () => void;
  compact?: boolean;
}) {
  const { submitCoupon } = useApp();

  const [platform, setPlatform] = useState('Swiggy');
  const [domain, setDomain] = useState('swiggy.com');
  const [category, setCategory] = useState<CouponCategory>('Food');
  const [code, setCode] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [minOrder, setMinOrder] = useState('299');
  const [paymentRequirement, setPaymentRequirement] = useState<string>('');
  const [offerKind, setOfferKind] = useState<OfferKind>('platform');
  const [expiryDate, setExpiryDate] = useState(DEFAULT_EXPIRY);
  const [stackable, setStackable] = useState(true);
  const [newUserOnly, setNewUserOnly] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdCode, setCreatedCode] = useState<string | null>(null);

  const handlePlatformChange = (value: string) => {
    setPlatform(value);
    const match = PLATFORM_DIRECTORY.find(
      (p) => p.platform.toLowerCase() === value.trim().toLowerCase(),
    );
    if (match) {
      setDomain(match.domain);
      setCategory(match.category);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setCreatedCode(null);

    if (!platform.trim() || !code.trim() || !title.trim()) {
      setError('Please complete platform, promo code, and discount details.');
      return;
    }

    setSubmitting(true);
    const res = await submitCoupon({
      platform: platform.trim(),
      domain: domain.trim() || undefined,
      category,
      code: code.trim().toUpperCase(),
      title: title.trim(),
      description: description.trim() || undefined,
      minOrder: Math.max(0, Number(minOrder) || 0),
      paymentRequirement: (paymentRequirement || null) as PaymentInstrumentId | null,
      offerKind,
      stackable,
      newUserOnly,
      expiryDate,
    });
    setSubmitting(false);

    if (!res.ok) {
      setError(res.error || 'Submission failed.');
      return;
    }

    setCreatedCode(res.coupon?.code ?? code.trim().toUpperCase());
    setCode('');
    setTitle('');
    setDescription('');
    onSuccess?.();
  };

  const inputClass =
    'w-full rounded-xl px-3.5 py-2.5 text-sm bg-[var(--surface-elevated)] border border-[var(--surface-border)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-emerald-500/60 transition-colors';
  const labelClass = 'block text-xs font-medium text-[var(--text-secondary)] mb-1.5';

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="rounded-xl p-3 bg-rose-500/10 border border-rose-500/25 text-rose-600 dark:text-rose-300 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {createdCode && (
        <div className="rounded-xl p-3 bg-emerald-500/12 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>
            <strong>{createdCode}</strong> is now live in the feed with a{' '}
            <em>Community Submitted</em> badge and neutral verification score.
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="submit-platform" className={labelClass}>
            Platform / Brand *
          </label>
          <input
            id="submit-platform"
            list="platform-suggestions"
            value={platform}
            onChange={(e) => handlePlatformChange(e.target.value)}
            placeholder="e.g. Swiggy, Amazon India"
            className={inputClass}
            required
          />
          <datalist id="platform-suggestions">
            {PLATFORM_DIRECTORY.map((p) => (
              <option key={p.domain} value={p.platform} />
            ))}
          </datalist>
        </div>

        <div>
          <label htmlFor="submit-domain" className={labelClass}>
            Website Domain
          </label>
          <input
            id="submit-domain"
            value={domain}
            onChange={(e) => setDomain(e.target.value)}
            placeholder="swiggy.com"
            className={`${inputClass} font-mono`}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="submit-code" className={labelClass}>
            Promo Code *
          </label>
          <input
            id="submit-code"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="e.g. SAVE150NOW"
            className={`${inputClass} font-mono tracking-wider uppercase`}
            required
          />
        </div>

        <div>
          <label htmlFor="submit-category" className={labelClass}>
            Category *
          </label>
          <select
            id="submit-category"
            value={category}
            onChange={(e) => setCategory(e.target.value as CouponCategory)}
            className={inputClass}
          >
            {CATEGORIES.filter((c) => c !== 'All').map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="submit-title" className={labelClass}>
          Discount Headline *
        </label>
        <input
          id="submit-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. Flat ₹150 OFF on Orders ₹499+"
          className={inputClass}
          required
        />
      </div>

      {!compact && (
        <div>
          <label htmlFor="submit-desc" className={labelClass}>
            Terms & Details (Optional)
          </label>
          <textarea
            id="submit-desc"
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Any city, SKU, or card BIN conditions shoppers should know..."
            className={`${inputClass} resize-none`}
          />
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label htmlFor="submit-min" className={labelClass}>
            Min Order (₹)
          </label>
          <input
            id="submit-min"
            type="number"
            min="0"
            value={minOrder}
            onChange={(e) => setMinOrder(e.target.value)}
            className={`${inputClass} font-mono tabular-nums`}
          />
        </div>

        <div>
          <label htmlFor="submit-payment" className={labelClass}>
            Payment Requirement
          </label>
          <select
            id="submit-payment"
            value={paymentRequirement}
            onChange={(e) => {
              const val = e.target.value;
              setPaymentRequirement(val);
              if (val && offerKind === 'platform') {
                setOfferKind('bank');
              }
            }}
            className={inputClass}
          >
            <option value="">Any Payment Mode</option>
            {PAYMENT_INSTRUMENTS.map((inst) => (
              <option key={inst.id} value={inst.id}>
                {inst.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="submit-expiry" className={labelClass}>
            Expiry Date *
          </label>
          <input
            id="submit-expiry"
            type="date"
            value={expiryDate}
            onChange={(e) => setExpiryDate(e.target.value)}
            className={`${inputClass} font-mono`}
            required
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-4 pt-1">
        <div className="flex items-center gap-1.5 rounded-lg p-1 bg-[var(--surface-elevated)] border border-[var(--surface-border)]">
          {(['platform', 'bank', 'cashback'] as OfferKind[]).map((kind) => (
            <button
              key={kind}
              type="button"
              onClick={() => setOfferKind(kind)}
              className={`px-2.5 py-1 rounded-md text-xs font-medium capitalize transition-colors cursor-pointer ${
                offerKind === kind
                  ? 'bg-emerald-500 text-zinc-950'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {kind}
            </button>
          ))}
        </div>

        <label className="inline-flex items-center gap-2 text-xs text-[var(--text-secondary)] cursor-pointer select-none">
          <input
            type="checkbox"
            checked={stackable}
            onChange={(e) => setStackable(e.target.checked)}
            className="accent-emerald-500 w-3.5 h-3.5"
          />
          Stackable with bank/cashback
        </label>

        <label className="inline-flex items-center gap-2 text-xs text-[var(--text-secondary)] cursor-pointer select-none">
          <input
            type="checkbox"
            checked={newUserOnly}
            onChange={(e) => setNewUserOnly(e.target.checked)}
            className="accent-emerald-500 w-3.5 h-3.5"
          />
          New Users Only
        </label>
      </div>

      <div className="pt-2 flex items-center justify-end gap-3">
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-zinc-950 text-sm font-semibold transition-colors cursor-pointer"
        >
          {submitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Publishing...
            </>
          ) : (
            <>
              <Send className="w-4 h-4" />
              Publish Community Code
            </>
          )}
        </button>
      </div>
    </form>
  );
}
