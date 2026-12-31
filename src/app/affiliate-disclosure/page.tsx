import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Affiliate Disclosure — CodePulse',
  description: 'How CodePulse uses affiliate links and earns commissions from partner networks.',
};

export default function AffiliateDisclosurePage() {
  return (
    <article className="max-w-3xl mx-auto card-surface rounded-2xl p-6 sm:p-8 space-y-5 text-sm text-[var(--text-secondary)] leading-relaxed">
      <h1 className="text-2xl font-semibold text-[var(--text-primary)]">Affiliate Disclosure</h1>
      <p>
        CodePulse participates in authorized affiliate marketing programs (such as Cuelinks and, when approved, Admitad). When you click a tracked merchant link (&ldquo;Get Code&rdquo; or &ldquo;Get Cashback&rdquo;) and make a qualifying purchase, we may earn an affiliate commission at <strong>no extra cost to you</strong>.
      </p>
      <p>
        All offers published on CodePulse come exclusively from authorized affiliate network APIs or manually verified sources with an explicit source, expiry date, and terms. We do not scrape competitor coupon sites, and we do not publish fake or invented promo codes.
      </p>
      <p>
        When a merchant offer supports cashback sharing, our tracked commission share is shown clearly as <strong>pending</strong> first — never as instant or guaranteed. Read full details in our{' '}
        <Link href="/cashback-terms" className="underline text-[var(--text-primary)]">
          Cashback Terms
        </Link>.
      </p>
    </article>
  );
}
