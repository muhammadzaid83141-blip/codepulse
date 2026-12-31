import { NextRequest } from 'next/server';
import { isAuthorizedAdmin } from '@/lib/admin-auth';
import { deleteCoupon, updateCoupon } from '@/lib/coupon-store';
import { jsonWithCors, optionsCorsResponse } from '@/lib/cors';
import type { PaymentInstrumentId, ProductScope } from '@/types/coupon';

export function OPTIONS() {
  return optionsCorsResponse();
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  if (!(await isAuthorizedAdmin(request)).ok) {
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
  if (!(await isAuthorizedAdmin(request)).ok) {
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
