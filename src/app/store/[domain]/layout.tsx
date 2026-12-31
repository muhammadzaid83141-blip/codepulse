import type { Metadata } from 'next';
import { PLATFORM_DIRECTORY } from '@/data/coupons';
import { normalizeDomain } from '@/lib/coupon-utils';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ domain: string }>;
}): Promise<Metadata> {
  const { domain: rawDomain } = await params;
  const domain = normalizeDomain(decodeURIComponent(rawDomain ?? ''));
  const entry = PLATFORM_DIRECTORY.find((p) => p.domain === domain);
  const name = entry?.platform ?? domain;

  return {
    title: `${name} Verified Coupons & Cashback — CodePulse`,
    description: `Check live verified ${name} (${domain}) coupons, deals, terms, and tracked pending cashback offers.`,
  };
}

export default function StoreLayout({ children }: { children: React.ReactNode }) {
  return children;
}
