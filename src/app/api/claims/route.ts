import { NextRequest } from 'next/server';
import { createCashbackClaim } from '@/lib/affiliate/sync';
import { jsonWithCors, optionsCorsResponse } from '@/lib/cors';
import { verifyRequestUser } from '@/lib/firebase-admin';

export function OPTIONS() {
  return optionsCorsResponse();
}

export async function POST(request: NextRequest) {
  const user = await verifyRequestUser(request);
  if (!user) {
    return jsonWithCors({ ok: false, error: 'Sign in required to submit a missing-cashback claim.' }, 401);
  }

  try {
    const body = (await request.json()) as {
      storeName?: string;
      orderId?: string;
      orderDate?: string;
      orderAmount?: number;
      note?: string;
    };

    if (!body.storeName?.trim()) {
      return jsonWithCors({ ok: false, error: 'Store name is required.' }, 400);
    }
    if (!body.orderId?.trim()) {
      return jsonWithCors({ ok: false, error: 'Order ID is required.' }, 400);
    }
    if (!body.orderDate?.trim()) {
      return jsonWithCors({ ok: false, error: 'Order date is required.' }, 400);
    }
    const orderAmount = Number(body.orderAmount ?? 0);
    if (!Number.isFinite(orderAmount) || orderAmount <= 0) {
      return jsonWithCors({ ok: false, error: 'Order amount must be greater than 0.' }, 400);
    }

    const claim = await createCashbackClaim({
      userId: user.uid,
      userEmail: user.email || null,
      storeName: body.storeName,
      orderId: body.orderId,
      orderDate: body.orderDate,
      orderAmount,
      note: body.note || '',
    });

    return jsonWithCors({ ok: true, claim }, 201);
  } catch (err) {
    console.error('POST /api/claims failed:', err);
    return jsonWithCors({ ok: false, error: 'Could not submit cashback claim.' }, 500);
  }
}
