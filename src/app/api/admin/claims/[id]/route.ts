import { NextRequest } from 'next/server';
import { isAuthorizedAdmin } from '@/lib/admin-auth';
import { COLLECTIONS } from '@/lib/affiliate/sync';
import { jsonWithCors, optionsCorsResponse } from '@/lib/cors';
import { getAdminDb } from '@/lib/firebase-admin';
import type { CashbackClaimRecord } from '@/types/affiliate';

const VALID_CLAIM_STATUSES = new Set<CashbackClaimRecord['status']>([
  'open',
  'reviewing',
  'resolved',
  'rejected',
]);

export function OPTIONS() {
  return optionsCorsResponse();
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await isAuthorizedAdmin(request);
  if (!auth.ok) {
    return jsonWithCors({ ok: false, error: 'Admin access required.' }, 403);
  }

  const { id } = await context.params;
  if (!id?.trim()) {
    return jsonWithCors({ ok: false, error: 'Claim id is required.' }, 400);
  }

  try {
    const body = (await request.json()) as { status?: CashbackClaimRecord['status'] };
    if (!body.status || !VALID_CLAIM_STATUSES.has(body.status)) {
      return jsonWithCors(
        { ok: false, error: 'Status must be open, reviewing, resolved, or rejected.' },
        400,
      );
    }

    const db = getAdminDb();
    const ref = db.collection(COLLECTIONS.claims).doc(id);
    const snap = await ref.get();
    if (!snap.exists) {
      return jsonWithCors({ ok: false, error: 'Claim not found.' }, 404);
    }

    await ref.update({ status: body.status });
    return jsonWithCors({
      ok: true,
      claim: { ...(snap.data() as CashbackClaimRecord), id: snap.id, status: body.status },
    });
  } catch (err) {
    console.error('PATCH /api/admin/claims/[id] failed:', err);
    return jsonWithCors({ ok: false, error: 'Could not update claim status.' }, 500);
  }
}
