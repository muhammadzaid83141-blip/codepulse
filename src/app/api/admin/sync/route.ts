import { NextRequest } from 'next/server';
import { isAuthorizedAdmin } from '@/lib/admin-auth';
import { getLastSyncRuns, getNetworkStatuses, syncOffersFromNetwork } from '@/lib/affiliate/sync';
import { jsonWithCors, optionsCorsResponse } from '@/lib/cors';
import type { OfferType } from '@/types/affiliate';

export function OPTIONS() {
  return optionsCorsResponse();
}

export async function GET(request: NextRequest) {
  const auth = await isAuthorizedAdmin(request);
  if (!auth.ok) {
    return jsonWithCors({ ok: false, error: 'Admin access required.' }, 403);
  }

  try {
    const [networks, runs] = await Promise.all([
      Promise.resolve(getNetworkStatuses()),
      getLastSyncRuns(10),
    ]);
    return jsonWithCors({ ok: true, networks, runs });
  } catch (err) {
    console.error('GET /api/admin/sync failed:', err);
    return jsonWithCors({ ok: false, error: 'Failed to load sync status.' }, 500);
  }
}

export async function POST(request: NextRequest) {
  const auth = await isAuthorizedAdmin(request);
  if (!auth.ok) {
    return jsonWithCors({ ok: false, error: 'Admin access required.' }, 403);
  }

  try {
    const body = (await request.json().catch(() => ({}))) as {
      network?: 'cuelinks' | 'admitad';
      offerType?: OfferType;
      validOn?: string;
      maxPages?: number;
    };
    const network = body.network === 'admitad' ? 'admitad' : 'cuelinks';
    const run = await syncOffersFromNetwork(network, {
      offerType: body.offerType === 'coupon' || body.offerType === 'deal' ? body.offerType : undefined,
      validOn: body.validOn?.trim() || undefined,
      maxPages: body.maxPages,
    });
    const networks = getNetworkStatuses();

    const httpStatus = run.status === 'error' ? 502 : 200;
    return jsonWithCors({ ok: run.status !== 'error', run, networks }, httpStatus);
  } catch (err) {
    console.error('POST /api/admin/sync failed:', err);
    return jsonWithCors({ ok: false, error: 'Sync execution failed.' }, 500);
  }
}
