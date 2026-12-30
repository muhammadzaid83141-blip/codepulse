import { NextRequest } from 'next/server';
import { deleteCoupon, updateCoupon } from '@/lib/coupon-store';
import { jsonWithCors, optionsCorsResponse } from '@/lib/cors';
import { verifyRequestUser } from '@/lib/firebase-admin';
import type { PaymentInstrumentId, ProductScope } from '@/types/coupon';

const ADMIN_EMAIL = process.env.CODEPULSE_ADMIN_EMAIL || 'muhammadzaid83141@gmail.com';

async function isAuthorizedAdmin(request: Request): Promise<boolean> {
  const configuredKey = process.env.CODEPULSE_INGEST_KEY;
  const providedKey = request.headers.get('x-ingest-key');
  if (configuredKey && providedKey && providedKey === configuredKey) {
    return true;
  }
  const user = await verifyRequestUser(request);
  return Boolean(user && user.email_verified === true && user.email === ADMIN_EMAIL);
}

export function OPTIONS() {
  return optionsCorsResponse();
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  if (!(await isAuthorizedAdmin(request))) {
    return jsonWithCors({ ok: false, error: 'Admin access required.' }, 403);
  }

  const { id } = await context.params;
  if (!id?.trim()) {
    return jsonWithCors({ ok: false, error: 'Coupon id is required.' }, 400);
  }

  try {
    const body = (await request.json()) as {
      title?: string;
      minOrder?: number;
      expiryDate?: string;
      stackable?: boolean;
      paymentRequirement?: PaymentInstrumentId | null;
      productScope?: ProductScope;
      applicableProduct?: string;
    };
    const updated = await updateCoupon(id, body);
    if (!updated) {
      return jsonWithCors({ ok: false, error: 'Coupon not found.' }, 404);
    }
    return jsonWithCors({ ok: true, coupon: updated });
  } catch {
    return jsonWithCors({ ok: false, error: 'Invalid JSON payload.' }, 400);
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  if (!(await isAuthorizedAdmin(request))) {
    return jsonWithCors({ ok: false, error: 'Admin access required.' }, 403);
  }

  const { id } = await context.params;
  if (!id?.trim()) {
    return jsonWithCors({ ok: false, error: 'Coupon id is required.' }, 400);
  }

  const deleted = await deleteCoupon(id);
  if (!deleted) {
    return jsonWithCors({ ok: false, error: 'Coupon not found.' }, 404);
  }
  return jsonWithCors({ ok: true, id });
}
