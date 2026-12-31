import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Contact & Grievance Officer — CodePulse',
  description: 'Reach CodePulse support for cashback queries, offer corrections, or grievance redressal.',
};

export default function ContactPage() {
  return (
    <article className="max-w-3xl mx-auto card-surface rounded-2xl p-6 sm:p-8 space-y-5 text-sm text-[var(--text-secondary)] leading-relaxed">
      <h1 className="text-2xl font-semibold text-[var(--text-primary)]">Contact &amp; Grievance</h1>
      <p>
        For missing cashback requests, please first submit your order details inside the{' '}
        <Link href="/wallet" className="underline text-[var(--text-primary)]">
          Cashback Wallet
        </Link>{' '}
        so your claim is linked directly to your account and click records.
      </p>
      <p>
        For data deletion requests, offer corrections, affiliate partnership inquiries, or grievance redressal (India), contact our support team:
      </p>
      <div className="rounded-xl p-4 bg-[var(--surface-elevated)] border border-[var(--surface-border)] space-y-1 text-xs">
        <p><strong className="text-[var(--text-primary)]">Platform:</strong> CodePulse</p>
        <p><strong className="text-[var(--text-primary)]">Email:</strong> muhammadzaid83141@gmail.com</p>
        <p><strong className="text-[var(--text-primary)]">Typical Response Window:</strong> 2–5 business days</p>
      </div>
    </article>
  );
}
