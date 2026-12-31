import type {
  AdapterStatus,
  FetchOffersParams,
  NormalizedSyncBatch,
  OfferSourceAdapter,
} from '@/lib/affiliate/adapter';

/**
 * Admitad adapter placeholder implementing the shared OfferSourceAdapter contract.
 * Intentionally emits zero fake data until ADMITAD_API_KEY and ADMITAD_PUBLISHER_ID
 * are configured and the publisher account is approved.
 */
export class AdmitadAdapter implements OfferSourceAdapter {
  readonly network = 'admitad' as const;

  getStatus(): AdapterStatus {
    const missingEnvVars: string[] = [];
    if (!process.env.ADMITAD_API_KEY?.trim()) missingEnvVars.push('ADMITAD_API_KEY');
    if (!process.env.ADMITAD_PUBLISHER_ID?.trim()) missingEnvVars.push('ADMITAD_PUBLISHER_ID');
    const configured = missingEnvVars.length === 0;
    return {
      network: this.network,
      configured,
      missingEnvVars,
      message: configured
        ? 'Admitad credentials detected. Adapter is ready for live API mapping once publisher feed access is enabled.'
        : 'Admitad is not configured yet. Add ADMITAD_API_KEY and ADMITAD_PUBLISHER_ID after publisher approval.',
    };
  }

  async fetchOffers(_params?: FetchOffersParams): Promise<NormalizedSyncBatch> {
    void _params;
    const status = this.getStatus();
    if (!status.configured) {
      throw new Error(status.message);
    }
    throw new Error(
      'Admitad live feed sync endpoint is pending publisher account approval. No fake offers generated.',
    );
  }
}
