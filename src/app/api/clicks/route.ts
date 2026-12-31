import { NextRequest } from 'next/server';
import { COLLECTIONS, recordClick } from '@/lib/affiliate/sync';
import { jsonWithCors, optionsCorsResponse } from '@/lib/cors';
import { getAdminDb, verifyRequestUser } from '@/lib/firebase-admin';
import type { OfferRecord } from '@/types/affiliate';

export function OPTIONS() {
  return optionsCorsResponse();
}

export async function POST(request: NextRequest) {
  const user = await verifyRequestUser(request);
  if (!user) {
    return jsonWithCors(
      { ok: false, error: 'Sign in with Google to track clicks and earn cashback.' },
      401,
    );
  }

  try {
    const body = (await request.json()) as {
      offerId?: string;
      storeId?: string;
      fallbackUrl?: string;
    };

    const offerId = body.offerId?.trim() || null;
    let storeId = body.storeId?.trim() || 'direct';
    let targetUrl = body.fallbackUrl?.trim() || '';

    if (offerId) {
      const db = getAdminDb();
      const snap = await db.collection(COLLECTIONS.offers).doc(offerId).get();
      if (!snap.exists) {
        return jsonWithCors({ ok: false, error: 'Offer not found.' }, 404);
      }
      const offer = snap.data() as OfferRecord;
      storeId = offer.store_id || storeId;
      targetUrl = offer.tracking_url || offer.landing_url || targetUrl;
    }

    if (!targetUrl || !/^https?:\/\//i.test(targetUrl)) {
      return jsonWithCors({ ok: false, error: 'Valid merchant target URL is required.' }, 400);
    }

    const { click, redirectUrl } = await recordClick({
      userId: user.uid,
      offerId,
      storeId,
      targetUrl,
    });

    return jsonWithCors({
      ok: true,
      clickId: click.id,
      subId: click.sub_id,
      redirectUrl,
    });
  } catch (err) {
    console.error('POST /api/clicks failed:', err);
    return jsonWithCors({ ok: false, error: 'Could not record click tracking event.' }, 500);
  }
}
