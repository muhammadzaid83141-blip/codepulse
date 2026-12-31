import { NextRequest } from 'next/server';
import { isAuthorizedAdmin } from '@/lib/admin-auth';
import { getAdminOverview } from '@/lib/affiliate/sync';
import { jsonWithCors, optionsCorsResponse } from '@/lib/cors';

export function OPTIONS() {
  return optionsCorsResponse();
}

export async function GET(request: NextRequest) {
  const auth = await isAuthorizedAdmin(request);
  if (!auth.ok) {
    return jsonWithCors({ ok: false, error: 'Admin access required.' }, 403);
  }

  try {
    const overview = await getAdminOverview();
    return jsonWithCors({ ok: true, ...overview });
  } catch (err) {
    console.error('GET /api/admin/overview failed:', err);
    return jsonWithCors({ ok: false, error: 'Failed to load admin overview.' }, 500);
  }
}
