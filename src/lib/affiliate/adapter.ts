import type { AffiliateNetwork, OfferRecord, OfferType, StoreRecord } from '@/types/affiliate';

export interface FetchOffersParams {
  page?: number;
  perPage?: number;
  offerType?: OfferType;
  validOn?: string; // YYYY-MM-DD
}

export interface AdapterStatus {
  network: AffiliateNetwork;
  configured: boolean;
  missingEnvVars: string[];
  message: string;
}

export interface NormalizedSyncBatch {
  stores: StoreRecord[];
  offers: OfferRecord[];
  hasMore: boolean;
  rawCount: number;
}

/**
 * Common interface for affiliate offer sources (Cuelinks, Admitad, etc.)
 * so new networks plug into the sync engine without changing UI code.
 */
export interface OfferSourceAdapter {
  readonly network: AffiliateNetwork;
  getStatus(): AdapterStatus;
  fetchOffers(params?: FetchOffersParams): Promise<NormalizedSyncBatch>;
}
