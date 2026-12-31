import type { Metadata } from 'next';
import { slugToCategory } from '@/lib/coupon-utils';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const label = slugToCategory(slug) ?? slug;
  return {
    title: `${label} Coupons & Tracked Cashback — CodePulse`,
    description: `Verified ${label} promo codes, deals, terms, and tracked cashback offers for Indian shoppers.`,
  };
}

export default function CategoryLayout({ children }: { children: React.ReactNode }) {
  return children;
}
