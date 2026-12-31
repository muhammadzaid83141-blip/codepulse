import { NextRequest } from 'next/server';
import { isAuthorizedAdmin } from '@/lib/admin-auth';
import { COLLECTIONS } from '@/lib/affiliate/sync';
import { jsonWithCors, optionsCorsResponse } from '@/lib/cors';
import { getAdminDb } from '@/lib/firebase-admin';
import type { CashbackStatus, TransactionRecord, WalletLedgerRecord, WalletLedgerType } from '@/types/affiliate';

const VALID_STATUSES = new Set<CashbackStatus>(['pending', 'confirmed', 'paid', 'reversed']);

function toLedgerType(status: CashbackStatus): WalletLedgerType {
  switch (status) {
    case 'confirmed':
      return 'cashback_confirmed';
    case 'paid':
      return 'cashback_paid';
    case 'reversed':
      return 'cashback_reversed';
    case 'pending':
    default:
      return 'cashback_pending';
  }
}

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
    return jsonWithCors({ ok: false, error: 'Transaction id is required.' }, 400);
  }

  try {
    const body = (await request.json()) as { status?: CashbackStatus };
    if (!body.status || !VALID_STATUSES.has(body.status)) {
      return jsonWithCors(
        { ok: false, error: 'Status must be pending, confirmed, paid, or reversed.' },
        400,
      );
    }

    const db = getAdminDb();
    const txRef = db.collection(COLLECTIONS.transactions).doc(id);
    const nowIso = new Date().toISOString();

    const updated = await db.runTransaction(async (tx) => {
      const snap = await tx.get(txRef);
      if (!snap.exists) return null;

      const current = snap.data() as TransactionRecord;
      const nextStatus = body.status!;
      const nextTx: TransactionRecord = {
        ...current,
        id: snap.id,
        status: nextStatus,
        validated_at: nextStatus === 'pending' ? current.validated_at : nowIso,
        updated_at: nowIso,
      };
      tx.update(txRef, {
        status: nextStatus,
        validated_at: nextTx.validated_at,
        updated_at: nowIso,
      });

      if (current.user_id) {
        const ledgerType = toLedgerType(nextStatus);
        const ledgerId = `${snap.id}_${ledgerType}`;
        const ledgerEntry: WalletLedgerRecord = {
          id: ledgerId,
          user_id: current.user_id,
          transaction_id: snap.id,
          amount: nextStatus === 'reversed' ? -Math.abs(current.user_cashback) : current.user_cashback,
          type: ledgerType,
          created_at: nowIso,
        };
        tx.set(db.collection(COLLECTIONS.walletLedger).doc(ledgerId), ledgerEntry);
      }

      return nextTx;
    });

    if (!updated) {
      return jsonWithCors({ ok: false, error: 'Transaction not found.' }, 404);
    }
    return jsonWithCors({ ok: true, transaction: updated });
  } catch (err) {
    console.error('PATCH /api/admin/transactions/[id] failed:', err);
    return jsonWithCors({ ok: false, error: 'Could not update transaction status.' }, 500);
  }
}
