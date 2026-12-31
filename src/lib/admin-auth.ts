import { verifyRequestUser } from '@/lib/firebase-admin';

export function getAdminEmail(): string {
  return process.env.CODEPULSE_ADMIN_EMAIL || 'muhammadzaid83141@gmail.com';
}

export async function isAuthorizedAdmin(request: Request): Promise<{ ok: boolean; uid?: string }> {
  const configuredKey = process.env.CODEPULSE_INGEST_KEY?.trim();
  const providedKey = request.headers.get('x-ingest-key')?.trim();
  if (configuredKey && providedKey && providedKey === configuredKey) {
    return { ok: true, uid: 'api-key-admin' };
  }
  const user = await verifyRequestUser(request);
  if (user && user.email_verified === true && user.email === getAdminEmail()) {
    return { ok: true, uid: user.uid };
  }
  return { ok: false };
}
