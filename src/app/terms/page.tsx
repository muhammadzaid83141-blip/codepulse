import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Terms of Use — CodePulse',
  description: 'Terms and conditions for using CodePulse coupon, deal, and cashback tracking services.',
};

export default function TermsPage() {
  return (
    <article className="max-w-3xl mx-auto card-surface rounded-2xl p-6 sm:p-8 space-y-5 text-sm text-[var(--text-secondary)] leading-relaxed">
      <h1 className="text-2xl font-semibold text-[var(--text-primary)]">Terms of Use</h1>
      <p>
        Offers, promo codes, terms, and expiry dates are supplied by authorized affiliate networks or manually verified sources. Merchants may change or discontinue an offer at any time without notice; always verify the final payable amount at merchant checkout.
      </p>
      <p>
        Cashback eligibility depends strictly on final tracking and validation by the merchant and affiliate network. Self-referrals, fraudulent orders, coupon abuse, or automated click manipulation will result in reversed cashback and account suspension.
      </p>
      <p>
        All trademarks, logos, and merchant names belong to their respective owners.
      </p>
    </article>
  );
}
