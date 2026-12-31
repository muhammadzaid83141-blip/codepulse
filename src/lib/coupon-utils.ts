import { PLATFORM_DIRECTORY } from '../data/coupons';
import type {
  Coupon,
  CouponWithMeta,
  PaymentInstrumentId,
  ProductScope,
  StackOfferBreakdown,
  StackingResult,
} from '../types/coupon';

export function getSuccessRate(workedCount: number, expiredCount: number): number | null {
  const total = workedCount + expiredCount;
  if (total === 0) return null;
  return Math.round((workedCount / total) * 100);
}

export function attachMeta(coupon: Coupon): CouponWithMeta {
  const totalVotes = coupon.workedCount + coupon.expiredCount;
  return {
    ...coupon,
    totalVotes,
    successRate: getSuccessRate(coupon.workedCount, coupon.expiredCount),
  };
}

export function formatINR(amount: number): string {
  const rounded = Math.max(0, Math.round(amount));
  return `₹${rounded.toLocaleString('en-IN')}`;
}

export function formatRelativeTime(isoString: string): string {
  const time = new Date(isoString).getTime();
  if (Number.isNaN(time)) return 'Recently';
  const diffSec = Math.max(0, Math.floor((Date.now() - time) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 30) return `${diffDays}d ago`;
  return new Date(isoString).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
  });
}

export function formatExpiry(dateStr: string): string {
  const dt = new Date(dateStr);
  if (Number.isNaN(dt.getTime())) return dateStr;
  return dt.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function getExpiryStatus(
  dateStr: string,
  nowMs: number,
): { status: 'expired' | 'expiring-soon' | 'active'; label: string; daysLeft: number } {
  const endDate = new Date(`${dateStr}T00:00:00Z`);
  if (Number.isNaN(endDate.getTime())) {
    return { status: 'active', label: `Exp ${dateStr}`, daysLeft: 999 };
  }
  const nowDate = new Date(nowMs);
  const todayUtc = Date.UTC(nowDate.getUTCFullYear(), nowDate.getUTCMonth(), nowDate.getUTCDate());
  const diffDays = Math.round((endDate.getTime() - todayUtc) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) {
    return { status: 'expired', label: 'Expired', daysLeft: diffDays };
  }
  if (diffDays === 0) {
    return { status: 'expiring-soon', label: 'Expires today', daysLeft: 0 };
  }
  if (diffDays <= 14) {
    return {
      status: 'expiring-soon',
      label: `Expiring in ${diffDays}d`,
      daysLeft: diffDays,
    };
  }
  return { status: 'active', label: `Exp ${formatExpiry(dateStr)}`, daysLeft: diffDays };
}

export function maskCode(code: string): string {
  if (code.length <= 4) return '•'.repeat(code.length);
  const head = code.slice(0, 2);
  const tail = code.slice(-2);
  const dots = '•'.repeat(Math.min(5, Math.max(3, code.length - 4)));
  return `${head}${dots}${tail}`;
}

export function isProbablyUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  if (/^https?:\/\//i.test(trimmed)) return true;
  if (/\s/.test(trimmed)) return false;
  return /^[a-z0-9-]+(\.[a-z0-9-]+)+(\/.*)?$/i.test(trimmed);
}

export function normalizeDomain(input: string): string {
  const trimmed = input.trim().toLowerCase();
  if (!trimmed) return '';

  let hostname = trimmed;
  try {
    const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    hostname = new URL(withProto).hostname.toLowerCase();
  } catch {
    hostname = trimmed.split('/')[0].split('?')[0].split('#')[0];
  }

  hostname = hostname.replace(/^(www|m|store|open|shop|app)\./i, '');

  const exactMatch = PLATFORM_DIRECTORY.find(
    (entry) =>
      hostname === entry.domain ||
      hostname.endsWith(`.${entry.domain}`) ||
      entry.aliases.some((alias) => {
        const clean = alias.toLowerCase().replace(/^(www|m|store|open|shop|app)\./i, '');
        return hostname === clean || hostname.endsWith(`.${clean}`);
      }),
  );
  if (exactMatch) return exactMatch.domain;

  const tokenMatch = PLATFORM_DIRECTORY.find((entry) =>
    entry.aliases.some((alias) => {
      const token = alias
        .toLowerCase()
        .replace(/^(www|m|store|open|shop|app)\./i, '')
        .replace(/\..+$/, '');
      return token.length >= 3 && hostname.includes(token);
    }),
  );

  return tokenMatch ? tokenMatch.domain : hostname;
}

export function findPlatformByQuery(input: string) {
  const normalized = normalizeDomain(input);
  const lower = input.trim().toLowerCase();
  return (
    PLATFORM_DIRECTORY.find(
      (p) =>
        p.domain === normalized ||
        p.platform.toLowerCase() === lower ||
        p.aliases.some((a) => a === lower || (normalized && p.domain.includes(normalized))),
    ) ?? null
  );
}

export function isCouponWalletEligible(
  coupon: Coupon,
  wallet: PaymentInstrumentId[],
): boolean {
  if (!coupon.paymentRequirement) return true;
  return wallet.includes(coupon.paymentRequirement);
}

export function getProductScope(
  coupon: Pick<Coupon, 'productScope' | 'applicableProduct'>,
): ProductScope {
  if (coupon.productScope === 'specific_product') return 'specific_product';
  if (coupon.productScope === 'all_products') return 'all_products';
  return coupon.applicableProduct?.trim() ? 'specific_product' : 'all_products';
}

export function isNoMinPurchase(coupon: Pick<Coupon, 'minOrder'>): boolean {
  return (Number(coupon.minOrder) || 0) <= 0;
}

export function isNoBankRequired(coupon: Pick<Coupon, 'paymentRequirement'>): boolean {
  return !coupon.paymentRequirement;
}

/**
 * Conservatively infers a matching `PaymentInstrumentId` from an offer's title & terms
 * when the bank/card restriction is unambiguous. Returns `null` for debit-only, PayZapp,
 * or non-listed bank offers so we never falsely hide or mislabel an offer.
 */
export function inferPaymentRequirement(
  title: string,
  terms: string = '',
): PaymentInstrumentId | null {
  const combined = `${title} ${terms}`.toLowerCase();
  if (/\ball users\b/.test(title.toLowerCase()) && !/(hdfc|icici|sbi|axis|kotak|onecard|phonepe|google pay|gpay|paytm|amazon pay|cred)/.test(title.toLowerCase())) {
    return null;
  }
  if (/payzapp/.test(combined)) return null;
  if (/amazon pay/.test(combined) && !/icici.*amazon pay.*credit/.test(combined)) return 'Amazon Pay Balance';
  if (/icici.*amazon pay.*credit|icici bank credit card|icici (?:sapphiro|emeralde)|icici exclusive|icici users/.test(combined)) {
    return 'ICICI Credit';
  }
  if (/hdfc (?:bank )?credit|hdfc offer|hdfc users|hdfc exclusive/.test(combined)) {
    return 'HDFC Credit';
  }
  if (/sbi ?card|sbi(?:\/ ?tata)? credit card/.test(combined)) return 'SBI Credit';
  if (/axis bank .*credit|axis neo/.test(combined)) return 'Axis Credit';
  if (/kotak (?:bank|exclusive|users|debit)/.test(combined)) return 'Kotak Debit';
  if (/onecard/.test(combined)) return 'OneCard';
  if (/phonepe/.test(combined)) return 'PhonePe';
  if (/google pay|\bgpay\b/.test(combined)) return 'Google Pay';
  if (/paytm/.test(combined) && !/(?:exclud|not valid on)[^.]*paytm/.test(combined)) return 'Paytm UPI';
  if (/cred pay|cred upi/.test(combined)) return 'CRED Pay';
  return null;
}

export function calculateCouponDiscount(coupon: Coupon, cartValue: number): number {
  if (cartValue <= 0 || cartValue < coupon.minOrder) return 0;
  let raw =
    coupon.discountType === 'flat'
      ? coupon.discountValue
      : (cartValue * coupon.discountValue) / 100;
  if (coupon.maxDiscount !== null && coupon.maxDiscount > 0) {
    raw = Math.min(raw, coupon.maxDiscount);
  }
  return Math.min(Math.round(raw), Math.round(cartValue));
}

export function computeBestStack(
  couponsForDomain: CouponWithMeta[],
  cartValue: number,
  wallet: PaymentInstrumentId[],
  matchWalletOnly: boolean,
  domain: string,
  platformName: string | null,
): StackingResult {
  const safeCart = Math.max(0, Number.isFinite(cartValue) ? cartValue : 0);

  const walletFiltered = matchWalletOnly
    ? couponsForDomain.filter((c) => isCouponWalletEligible(c, wallet))
    : couponsForDomain;

  const eligible = walletFiltered.filter((c) => safeCart >= c.minOrder);
  const ineligibleCount = couponsForDomain.length - eligible.length;

  if (eligible.length === 0 || safeCart === 0) {
    return {
      domain,
      platform: platformName ?? couponsForDomain[0]?.platform ?? null,
      cartValue: safeCart,
      originalPayable: safeCart,
      finalPayable: safeCart,
      totalSavings: 0,
      savingsPercent: 0,
      appliedOffers: [],
      ineligibleCount,
      eligibleCount: eligible.length,
      reasoning:
        safeCart === 0
          ? 'Enter a cart value to compute your exact stacked savings.'
          : matchWalletOnly
            ? 'No eligible codes match your current cart value and saved wallet instruments.'
            : 'Cart value is below the minimum order threshold for available coupons.',
    };
  }

  const platformOffers = eligible.filter((c) => c.offerKind === 'platform');
  const bankOffers = eligible.filter((c) => c.offerKind === 'bank');
  const cashbackOffers = eligible.filter((c) => c.offerKind === 'cashback');

  const rankByDiscountThenScore = (a: CouponWithMeta, b: CouponWithMeta) => {
    const da = calculateCouponDiscount(a, safeCart);
    const db = calculateCouponDiscount(b, safeCart);
    if (db !== da) return db - da;
    return (b.successRate ?? 50) - (a.successRate ?? 50);
  };

  let bestCombo: StackOfferBreakdown[] = [];
  let bestSavings = 0;

  const evaluateCombo = (list: CouponWithMeta[]) => {
    let remaining = safeCart;
    let total = 0;
    const breakdown: StackOfferBreakdown[] = [];

    for (const coupon of list) {
      if (remaining <= 0) break;
      const base = coupon.offerKind === 'platform' ? safeCart : remaining;
      const discount = Math.min(calculateCouponDiscount(coupon, base), remaining);
      if (discount <= 0) continue;
      breakdown.push({
        coupon,
        discountAmount: discount,
        appliedOn: base,
        label:
          coupon.offerKind === 'platform'
            ? 'Platform Code'
            : coupon.offerKind === 'bank'
              ? 'Bank Offer'
              : 'UPI / Wallet Cashback',
      });
      remaining -= discount;
      total += discount;
    }

    if (total > bestSavings) {
      bestSavings = total;
      bestCombo = breakdown;
    }
  };

  // Single offers (handles non-stackable winners)
  for (const c of eligible) {
    evaluateCombo([c]);
  }

  // Platform + Bank (when both stackable)
  for (const p of platformOffers) {
    if (!p.stackable) continue;
    for (const b of bankOffers) {
      if (!b.stackable) continue;
      evaluateCombo([p, b]);
    }
    for (const cb of cashbackOffers) {
      if (!cb.stackable) continue;
      evaluateCombo([p, cb]);
    }
  }

  // Best Bank + Cashback
  for (const b of bankOffers) {
    if (!b.stackable) continue;
    for (const cb of cashbackOffers) {
      if (!cb.stackable) continue;
      evaluateCombo([b, cb]);
    }
  }

  // Triple stack when platform + bank + cashback are all stackable
  const topPlatform = [...platformOffers].filter((c) => c.stackable).sort(rankByDiscountThenScore)[0];
  const topBank = [...bankOffers].filter((c) => c.stackable).sort(rankByDiscountThenScore)[0];
  const topCashback = [...cashbackOffers].filter((c) => c.stackable).sort(rankByDiscountThenScore)[0];
  if (topPlatform && topBank && topCashback) {
    // Only stack bank + cashback together if they require different payment instruments or none
    if (
      !topBank.paymentRequirement ||
      !topCashback.paymentRequirement ||
      topBank.paymentRequirement === topCashback.paymentRequirement
    ) {
      evaluateCombo([topPlatform, topBank, topCashback]);
    } else {
      evaluateCombo([topPlatform, topBank]);
      evaluateCombo([topPlatform, topCashback]);
    }
  }

  const finalPayable = Math.max(0, safeCart - bestSavings);
  const savingsPercent = safeCart > 0 ? Math.round((bestSavings / safeCart) * 100) : 0;
  const reasoning =
    bestCombo.length >= 2
      ? `Stacked ${bestCombo.length} compatible offers (${bestCombo.map((o) => o.label).join(' + ')}) for maximum net savings.`
      : bestCombo.length === 1
        ? `Single best offer applied (${bestCombo[0].coupon.code}). No additional compatible offer increased your savings.`
        : 'No savings could be computed.';

  return {
    domain,
    platform: platformName ?? eligible[0]?.platform ?? null,
    cartValue: safeCart,
    originalPayable: safeCart,
    finalPayable,
    totalSavings: bestSavings,
    savingsPercent,
    appliedOffers: bestCombo,
    ineligibleCount,
    eligibleCount: eligible.length,
    reasoning,
  };
}

export const CATEGORY_SLUG_MAP: Record<string, string> = {
  shopping: 'Shopping',
  food: 'Food',
  'quick-commerce': 'Quick Commerce',
  travel: 'Travel',
  fashion: 'Fashion',
  'tech-saas': 'Tech & SaaS',
  entertainment: 'Entertainment',
  gaming: 'Gaming',
};

export function categoryToSlug(category: string): string {
  const normalized = category.trim().toLowerCase();
  for (const [slug, label] of Object.entries(CATEGORY_SLUG_MAP)) {
    if (label.toLowerCase() === normalized) return slug;
  }
  return normalized.replace(/&/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

export function slugToCategory(slug: string): string | null {
  return CATEGORY_SLUG_MAP[slug.trim().toLowerCase()] ?? null;
}

