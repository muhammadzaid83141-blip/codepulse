'use client';

import { AlertCircle, CheckCircle2, Loader2, Send } from 'lucide-react';
import { useState } from 'react';
import { useApp } from '@/components/AppProvider';
import { CATEGORIES, PAYMENT_INSTRUMENTS, PLATFORM_DIRECTORY } from '@/data/coupons';
import type { CouponCategory, OfferKind, PaymentInstrumentId, ProductScope } from '@/types/coupon';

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
  const [sourceLabel, setSourceLabel] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [minOrder, setMinOrder] = useState('0');
  const [paymentRequirement, setPaymentRequirement] = useState<string>('');
  const [productScope, setProductScope] = useState<ProductScope>('all_products');
  const [applicableProduct, setApplicableProduct] = useState('');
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
    if (!sourceLabel.trim()) {
      setError('Please specify the verification source (e.g. Official Merchant Page).');
      return;
    }
    if (!description.trim()) {
      setError('Please enter offer terms & conditions.');
      return;
    }
    if (productScope === 'specific_product' && !applicableProduct.trim()) {
      setError('Please enter which specific product or category this code applies to.');
      return;
    }

    setSubmitting(true);
    const res = await submitCoupon({
      platform: platform.trim(),
      domain: domain.trim() || undefined,
      category,
      code: code.trim().toUpperCase(),
      title: title.trim(),
      description: description.trim(),
      terms: description.trim(),
      sourceLabel: sourceLabel.trim(),
      sourceUrl: sourceUrl.trim() || undefined,
      minOrder: Math.max(0, Number(minOrder) || 0),
      paymentRequirement: (paymentRequirement || null) as PaymentInstrumentId | null,
      productScope,
      applicableProduct:
        productScope === 'specific_product' ? applicableProduct.trim() : undefined,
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
    setApplicableProduct('');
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

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="submit-source" className={labelClass}>
            Verification Source *
          </label>
          <input
            id="submit-source"
            value={sourceLabel}
            onChange={(e) => setSourceLabel(e.target.value)}
            placeholder="e.g. Official Merchant Page / Newsletter"
            className={inputClass}
            required
          />
        </div>
        <div>
          <label htmlFor="submit-source-url" className={labelClass}>
            Source URL (Optional)
          </label>
          <input
            id="submit-source-url"
            type="url"
            value={sourceUrl}
            onChange={(e) => setSourceUrl(e.target.value)}
            placeholder="https://merchant.example/offers"
            className={inputClass}
          />
        </div>
      </div>

      <div>
        <label htmlFor="submit-desc" className={labelClass}>
          Terms &amp; Conditions *
        </label>
        <textarea
          id="submit-desc"
          rows={compact ? 2 : 3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Required: eligible products, min order, user limits, or card restrictions..."
          className={`${inputClass} resize-none`}
          required
        />
      </div>

      <div className="space-y-3 rounded-xl p-3.5 bg-[var(--surface-elevated)] border border-[var(--surface-border)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <span className="text-xs font-medium text-[var(--text-secondary)]">
            Applicable Products *
          </span>
          <div className="flex items-center gap-1.5 rounded-lg p-1 bg-[var(--surface-card)] border border-[var(--surface-border)] w-fit">
            <button
              type="button"
              onClick={() => setProductScope('all_products')}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                productScope === 'all_products'
                  ? 'bg-emerald-500 text-zinc-950 font-semibold'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              Every Product (Sitewide)
            </button>
            <button
              type="button"
              onClick={() => setProductScope('specific_product')}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                productScope === 'specific_product'
                  ? 'bg-violet-500 text-white font-semibold'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              Specific Product
            </button>
          </div>
        </div>

        {productScope === 'specific_product' && (
          <div>
            <label htmlFor="submit-product" className={labelClass}>
              Specific Product / Category *
            </label>
            <input
              id="submit-product"
              value={applicableProduct}
              onChange={(e) => setApplicableProduct(e.target.value)}
              placeholder="e.g. Branded Sneakers, TWS Earbuds, Pizza Mania, Full-Body Lab Test"
              className={inputClass}
              required
            />
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="submit-min" className="text-xs font-medium text-[var(--text-secondary)]">
              Min Order (₹)
            </label>
            <button
              type="button"
              onClick={() => setMinOrder('0')}
              className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-teal-500/15 text-teal-700 dark:text-teal-300 border border-teal-500/25 cursor-pointer"
            >
              No Min (₹0)
            </button>
          </div>
          <input
            id="submit-min"
            type="number"
            min="0"
            value={minOrder}
            onChange={(e) => setMinOrder(e.target.value)}
            placeholder="0 = No min purchase"
            className={`${inputClass} font-mono tabular-nums`}
          />
        </div>

        <div>
          <label htmlFor="submit-payment" className={labelClass}>
            Card / Bank Requirement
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
            <option value="">No Card / Bank Needed (Any)</option>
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
