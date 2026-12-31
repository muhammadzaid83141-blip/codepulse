import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Privacy Policy — CodePulse',
  description: 'How CodePulse collects, stores, and protects account and click-tracking data.',
};

export default function PrivacyPage() {
  return (
    <article className="max-w-3xl mx-auto card-surface rounded-2xl p-6 sm:p-8 space-y-5 text-sm text-[var(--text-secondary)] leading-relaxed">
      <h1 className="text-2xl font-semibold text-[var(--text-primary)]">Privacy Policy</h1>
      <p>
        CodePulse uses Google Sign-In (Firebase Authentication) to identify your account when you save payment preferences, bookmark offers, submit feedback, or track affiliate cashback clicks.
      </p>
      <p>
        We store only the minimum data needed to operate cashback tracking: your Firebase user ID, email address, saved card/UPI preferences (labels only — never card numbers, CVVs, or UPI PINs), generated click <code>sub_id</code> values, affiliate postback transaction statuses, and any missing-cashback claims you submit.
      </p>
      <p>
        We never sell your personal data. You may sign out at any time or contact us via our grievance page to request account data deletion.
      </p>
    </article>
  );
}
