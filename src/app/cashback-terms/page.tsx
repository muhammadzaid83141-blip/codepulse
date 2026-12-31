import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Cashback Terms — CodePulse',
  description: 'How cashback tracking, statuses, minimum payout, and missing-cashback claims work on CodePulse.',
};

export default function CashbackTermsPage() {
  return (
    <article className="max-w-3xl mx-auto card-surface rounded-2xl p-6 sm:p-8 space-y-5 text-sm text-[var(--text-secondary)] leading-relaxed">
      <h1 className="text-2xl font-semibold text-[var(--text-primary)]">Cashback Terms</h1>
      <p>
        Cashback on CodePulse is <strong>never instant</strong>. Every tracked purchase moves strictly through these four states:
      </p>
      <ul className="list-disc pl-5 space-y-1.5">
        <li><strong className="text-[var(--text-primary)]">Pending:</strong> Order tracked via your unique click sub ID after purchase. Awaiting merchant validation.</li>
        <li><strong className="text-[var(--text-primary)]">Confirmed:</strong> Return/cancellation window has closed and the affiliate network marked the commission payable.</li>
        <li><strong className="text-[var(--text-primary)]">Paid:</strong> Confirmed cashback has been paid out to you.</li>
        <li><strong className="text-[var(--text-primary)]">Reversed:</strong> Order was cancelled, returned, modified, or rejected by the merchant/network.</li>
      </ul>
      <p>
        <strong className="text-[var(--text-primary)]">Minimum payout:</strong> ₹250 in confirmed cashback.
      </p>
      <p>
        If a tracked order does not appear as pending within 72 hours, submit a request via the missing-cashback claim form in your{' '}
        <Link href="/wallet" className="underline text-[var(--text-primary)]">
          Cashback Wallet
        </Link>.
      </p>
    </article>
  );
}
