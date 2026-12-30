import { NextRequest } from 'next/server';
import { voteOnCoupon } from '@/lib/coupon-store';
import { jsonWithCors, optionsCorsResponse } from '@/lib/cors';
import { verifyRequestUser } from '@/lib/firebase-admin';
import type { VoteType } from '@/types/coupon';

export function OPTIONS() {
  return optionsCorsResponse();
}

export async function POST(request: NextRequest) {
  const user = await verifyRequestUser(request);
  if (!user) {
    return jsonWithCors(
      { ok: false, error: 'Sign in with Google to verify or report promo codes.' },
      401,
    );
  }

  try {
    const body = (await request.json()) as { id?: string; vote?: VoteType };
    const { id, vote } = body;

    if (!id || typeof id !== 'string') {
      return jsonWithCors({ ok: false, error: 'Coupon id is required.' }, 400);
    }
    if (vote !== 'worked' && vote !== 'expired') {
      return jsonWithCors({ ok: false, error: 'Vote must be "worked" or "expired".' }, 400);
    }

    const updated = await voteOnCoupon(id, vote, user.uid);
    if (!updated) {
      return jsonWithCors({ ok: false, error: 'Coupon not found.' }, 404);
    }

    return jsonWithCors({
      ok: true,
      coupon: updated,
      successRate: updated.successRate,
    });
  } catch (err) {
    console.error('POST /api/coupons/vote failed:', err);
    return jsonWithCors({ ok: false, error: 'Invalid JSON payload or vote failed.' }, 400);
  }
}
