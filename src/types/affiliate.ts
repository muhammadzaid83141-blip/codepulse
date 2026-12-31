import type { CouponCategory } from './coupon';

export type AffiliateNetwork = 'cuelinks' | 'admitad' | 'manual';
export type OfferType = 'coupon' | 'deal';
export type RecordStatus = 'active' | 'inactive';
export type VerificationStatus = 'network_verified' | 'manually_verified' | 'unverified';
export type CashbackStatus = 'pending' | 'confirmed' | 'paid' | 'reversed';
export type WalletLedgerType =
  | 'cashback_pending'
  | 'cashback_confirmed'
  | 'cashback_paid'
  | 'cashback_reversed';

export interface StoreRecord {
  id: string;
  name: string;
  slug: string;
  logo_url: string | null;
  website_url: string;
  category: CouponCategory;
  network: AffiliateNetwork | null;
  campaign_id: string | null;
  cashback_rate: number | null; // null unless confirmed from real network terms
  cashback_note?: string | null;
  status: RecordStatus;
  updated_at?: string;
}

export interface OfferRecord {
  id: string; // deterministic: `${source}_${external_id}` enforcing unique (source, external_id)
  store_id: string;
  store_name: string;
  store_domain: string;
  category: CouponCategory;
  source: AffiliateNetwork;
  external_id: string;
  title: string;
  description: string;
  code: string | null; // null when "No code needed"
  offer_type: OfferType;
  tracking_url: string | null;
  landing_url: string;
  discount_type: 'flat' | 'percent' | null;
  discount_value: number | null;
  max_discount: number | null;
  min_order: number | null;
  start_date: string | null;
  end_date: string;
  last_verified_at: string;
  verification_status: VerificationStatus;
  terms: string;
  status: RecordStatus;
  worked_count: number;
  expired_count: number;
  cashback_eligible: boolean;
  cashback_rate: number | null;
  owner_id?: string;
}

export interface ClickRecord {
  id: string;
  user_id: string;
  offer_id: string | null;
  store_id: string;
  sub_id: string;
  tracking_url: string;
  created_at: string;
}

export interface TransactionRecord {
  id: string; // deterministic: `${network}_${network_transaction_id}` enforcing unique (network, network_transaction_id)
  network: AffiliateNetwork;
  network_transaction_id: string;
  click_id: string | null;
  sub_id: string;
  user_id: string | null;
  store_name?: string | null;
  sale_amount: number;
  commission: number;
  user_cashback: number;
  status: CashbackStatus;
  created_at: string;
  validated_at: string | null;
  updated_at: string;
}

export interface WalletLedgerRecord {
  id: string; // deterministic: `${transaction_id}_${type}` preventing duplicate ledger rows
  user_id: string;
  transaction_id: string;
  amount: number;
  type: WalletLedgerType;
  created_at: string;
}

export interface SyncRunRecord {
  id: string;
  network: AffiliateNetwork;
  status: 'success' | 'skipped' | 'error';
  started_at: string;
  finished_at: string;
  fetched_count: number;
  upserted_count: number;
  deactivated_count: number;
  message: string;
}

export interface CashbackClaimRecord {
  id: string;
  user_id: string;
  user_email: string | null;
  store_name: string;
  order_id: string;
  order_date: string;
  order_amount: number;
  note: string;
  status: 'open' | 'reviewing' | 'resolved' | 'rejected';
  created_at: string;
}

export interface FeedbackReportRecord {
  id: string;
  offer_id: string;
  user_id: string;
  vote: 'worked' | 'expired';
  comment: string | null;
  created_at: string;
}
