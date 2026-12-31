import { NextRequest } from 'next/server';
import { getUserWalletSummary } from '@/lib/affiliate/sync';
import { jsonWithCors, optionsCorsResponse } from '@/lib/cors';
import { verifyRequestUser } from '@/lib/firebase-admin';

export function OPTIONS() {
  return optionsCorsResponse();
}

export async function GET(request: NextRequest) {
  const user = await verifyRequestUser(request);
  if (!user) {
    return jsonWithCors({ ok: false, error: 'Sign in required to view cashback wallet.' }, 401);
  }

  try {
    const summary = await getUserWalletSummary(user.uid);
    return jsonWithCors({ ok: true, ...summary });
  } catch (err) {
    console.error('GET /api/wallet failed:', err);
    return jsonWithCors({ ok: false, error: 'Failed to load cashback wallet.' }, 500);
  }
}
