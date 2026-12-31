import { listStores } from '@/lib/affiliate/sync';
import { jsonWithCors, optionsCorsResponse } from '@/lib/cors';

export function OPTIONS() {
  return optionsCorsResponse();
}

export async function GET() {
  try {
    const stores = (await listStores()).filter((s) => s.status === 'active');
    return jsonWithCors({ ok: true, count: stores.length, stores });
  } catch (err) {
    console.error('GET /api/stores failed:', err);
    return jsonWithCors({ ok: false, error: 'Failed to load stores.' }, 500);
  }
}
