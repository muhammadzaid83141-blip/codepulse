import { PAYMENT_INSTRUMENTS, PLATFORM_DIRECTORY } from '../data/coupons';
import type { CouponCategory, NewCouponPayload, PaymentInstrumentId } from '../types/coupon';

const DEFAULT_EXPIRY = () => {
  const dt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  return dt.toISOString().slice(0, 10);
};

function detectPlatform(line: string) {
  const lower = line.toLowerCase();
  return (
    PLATFORM_DIRECTORY.find(
      (p) =>
        lower.includes(p.platform.toLowerCase()) ||
        p.aliases.some((alias) => lower.includes(alias)),
    ) ?? null
  );
}

function detectPayment(line: string): PaymentInstrumentId | null {
  const lower = line.toLowerCase();
  for (const inst of PAYMENT_INSTRUMENTS) {
    const key = inst.id.toLowerCase();
    const short = inst.shortLabel.toLowerCase();
    if (lower.includes(key) || lower.includes(short)) {
      return inst.id;
    }
    if (inst.id === 'HDFC Credit' && lower.includes('hdfc')) return inst.id;
    if (inst.id === 'ICICI Credit' && lower.includes('icici')) return inst.id;
    if (inst.id === 'SBI Credit' && lower.includes('sbi')) return inst.id;
    if (inst.id === 'Axis Credit' && lower.includes('axis')) return inst.id;
    if (inst.id === 'Kotak Debit' && lower.includes('kotak')) return inst.id;
    if (inst.id === 'Google Pay' && lower.includes('gpay')) return inst.id;
    if (inst.id === 'Amazon Pay Balance' && lower.includes('amazon pay')) return inst.id;
    if (inst.id === 'CRED Pay' && lower.includes('cred')) return inst.id;
  }
  return null;
}

function detectCode(line: string): string | null {
  const explicit =
    line.match(/(?:code|coupon|promo|use)\s*[:=-]?\s*([A-Z0-9]{4,18})/i) ??
    line.match(/\b([A-Z][A-Z0-9]{4,15})\b/);
  return explicit ? explicit[1].toUpperCase() : null;
}

function detectMinOrder(line: string): number {
  const match = line.match(
    /(?:above|min(?:imum)?(?:\s+order|\s+cart)?|orders?\s+of|on)\s*₹?\s*(\d[\d,]*)/i,
  );
  return match ? Number(match[1].replace(/,/g, '')) : 0;
}

function detectDiscount(line: string): {
  title: string;
  discountType: 'flat' | 'percent';
  discountValue: number;
  maxDiscount: number | null;
} {
  const pct = line.match(/(\d+(?:\.\d+)?)\s*%\s*(?:off|instant\s*discount|discount|back)?/i);
  const maxMatch = line.match(/up\s*to\s*₹?\s*(\d[\d,]*)/i);
  const flat = line.match(/(?:flat\s*)?₹\s*(\d[\d,]*)\s*(?:off|instant\s*off|back|cashback)?/i);

  if (pct) {
    const val = Number(pct[1]);
    const cap = maxMatch ? Number(maxMatch[1].replace(/,/g, '')) : 500;
    return {
      title: `${val}% OFF${maxMatch ? ` up to ₹${cap.toLocaleString('en-IN')}` : ''}`,
      discountType: 'percent',
      discountValue: val,
      maxDiscount: cap,
    };
  }

  if (flat) {
    const val = Number(flat[1].replace(/,/g, ''));
    return {
      title: `Flat ₹${val.toLocaleString('en-IN')} OFF`,
      discountType: 'flat',
      discountValue: val,
      maxDiscount: val,
    };
  }

  return {
    title: line.slice(0, 68).trim(),
    discountType: 'flat',
    discountValue: 100,
    maxDiscount: 100,
  };
}

/**
 * Parses unstructured deal snippets (one per line) into structured NewCouponPayload items.
 * Example: "Swiggy: Flat ₹200 OFF above ₹699 with code FEST200 (HDFC Credit)"
 */
export function parseRawDealLines(rawText: string): {
  parsed: NewCouponPayload[];
  unparsed: string[];
} {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith('#'));

  const parsed: NewCouponPayload[] = [];
  const unparsed: string[] = [];

  for (const line of lines) {
    const platform = detectPlatform(line);
    const code = detectCode(line);

    if (!platform || !code) {
      unparsed.push(line);
      continue;
    }

    const discount = detectDiscount(line);
    const minOrder = detectMinOrder(line);
    const paymentRequirement = detectPayment(line);
    const newUserOnly = /\b(new\s*user|first\s*order|welcome)\b/i.test(line);
    const isCashback = /\b(cashback|wallet\s*back|back)\b/i.test(line);
    const stackable = /\bstack/i.test(line) || paymentRequirement !== null;

    parsed.push({
      platform: platform.platform,
      domain: platform.domain,
      category: platform.category as CouponCategory,
      code,
      title: discount.title,
      description: line,
      discountType: discount.discountType,
      discountValue: discount.discountValue,
      maxDiscount: discount.maxDiscount,
      minOrder,
      paymentRequirement,
      newUserOnly,
      offerKind: isCashback ? 'cashback' : paymentRequirement ? 'bank' : 'platform',
      stackable,
      expiryDate: DEFAULT_EXPIRY(),
    });
  }

  return { parsed, unparsed };
}
