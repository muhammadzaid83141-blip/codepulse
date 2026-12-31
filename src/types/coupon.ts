export type Category =
  | 'All'
  | 'Shopping'
  | 'Food'
  | 'Quick Commerce'
  | 'Travel'
  | 'Fashion'
  | 'Tech & SaaS'
  | 'Entertainment'
  | 'Gaming';

export type CouponCategory = Exclude<Category, 'All'>;

export type PaymentInstrumentId =
  | 'HDFC Credit'
  | 'ICICI Credit'
  | 'SBI Credit'
  | 'Axis Credit'
  | 'Kotak Debit'
  | 'OneCard'
  | 'PhonePe'
  | 'Google Pay'
  | 'Paytm UPI'
  | 'Amazon Pay Balance'
  | 'CRED Pay';

export type OfferKind = 'platform' | 'bank' | 'cashback';
export type DiscountType = 'flat' | 'percent';
export type CouponSource = 'verified' | 'community';
export type VoteType = 'worked' | 'expired';
export type ProductScope = 'all_products' | 'specific_product';

export interface PaymentInstrument {
  id: PaymentInstrumentId;
  label: string;
  shortLabel: string;
  kind: 'card' | 'upi';
  issuer: string;
  accent: string;
  typicalPerk: string;
}

export interface Coupon {
  id: string;
  platform: string;
  domain: string;
  brandInitials: string;
  brandColor: string;
  category: CouponCategory;
  title: string;
  description: string;
  code: string;
  discountType: DiscountType;
  discountValue: number;
  maxDiscount: number | null;
  minOrder: number;
  currency: 'INR';
  paymentRequirement: PaymentInstrumentId | null;
  newUserOnly: boolean;
  offerKind: OfferKind;
  productScope?: ProductScope;
  applicableProduct?: string;
  stackable: boolean;
  stackingNote?: string;
  workedCount: number;
  expiredCount: number;
  lastVerifiedAt: string;
  expiryDate: string;
  source: CouponSource;
  sourceLabel?: string;
  sourceUrl?: string;
  noCodeRequired?: boolean;
  tags: string[];
  autoApply?: boolean;
  // Affiliate / network metadata
  network?: 'cuelinks' | 'admitad' | 'manual';
  externalId?: string;
  storeId?: string;
  offerType?: 'coupon' | 'deal';
  trackingUrl?: string | null;
  landingUrl?: string | null;
  startDate?: string | null;
  terms?: string;
  verificationStatus?: 'network_verified' | 'manually_verified' | 'unverified';
  cashbackEligible?: boolean;
  cashbackRate?: number | null;
  status?: 'active' | 'inactive';
}

export interface CouponWithMeta extends Coupon {
  successRate: number | null;
  totalVotes: number;
}

export interface StackOfferBreakdown {
  coupon: CouponWithMeta;
  discountAmount: number;
  appliedOn: number;
  label: string;
}

export interface StackingResult {
  domain: string;
  platform: string | null;
  cartValue: number;
  originalPayable: number;
  finalPayable: number;
  totalSavings: number;
  savingsPercent: number;
  appliedOffers: StackOfferBreakdown[];
  ineligibleCount: number;
  eligibleCount: number;
  reasoning: string;
}

export interface NewCouponPayload {
  platform: string;
  domain?: string;
  category: CouponCategory;
  title: string;
  description?: string;
  code: string;
  discountType?: DiscountType;
  discountValue?: number;
  maxDiscount?: number | null;
  minOrder: number;
  paymentRequirement: PaymentInstrumentId | null;
  newUserOnly?: boolean;
  offerKind?: OfferKind;
  productScope?: ProductScope;
  applicableProduct?: string;
  sourceLabel?: string;
  sourceUrl?: string;
  terms?: string;
  noCodeRequired?: boolean;
  stackable?: boolean;
  stackingNote?: string;
  expiryDate: string;
}
