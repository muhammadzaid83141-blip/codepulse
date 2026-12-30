'use client';

import { ShieldCheck, Users } from 'lucide-react';
import { useMemo } from 'react';
import { useApp } from '@/components/AppProvider';
import { CouponCard } from '@/components/CouponCard';
import { SubmitCouponForm } from '@/components/SubmitCouponForm';

export default function SubmitPage() {
  const { coupons } = useApp();

  const communityCoupons = useMemo(
    () => coupons.filter((c) => c.source === 'community'),
    [coupons],
  );

  return (
    <div className="space-y-8">
      <section className="space-y-1.5">
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--text-primary)]">
          Submit & Verify a Code
        </h1>
        <p className="text-sm text-[var(--text-secondary)] max-w-2xl">
          Found a working promo code or bank BIN offer? Publish it here — it appears instantly in the live feed and Chrome Extension with a neutral verification meter until shoppers confirm it works.
        </p>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 card-surface rounded-2xl p-5 sm:p-6">
          <h2 className="text-base font-semibold text-[var(--text-primary)] mb-4">
            New Promo Code Details
          </h2>
          <SubmitCouponForm />
        </section>

        <aside className="lg:col-span-5 space-y-4">
          <div className="card-surface rounded-2xl p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-500" />
              Trust & Verification Rules
            </h2>
            <ul className="space-y-2 text-xs text-[var(--text-secondary)] leading-relaxed list-disc pl-4">
              <li>Every new code starts at a neutral <strong>Unverified yet</strong> state to prevent fake inflation.</li>
              <li>Shoppers tap <strong>Worked</strong> or <strong>Expired</strong> directly on the card or Chrome Extension to update the live score.</li>
              <li>Include exact minimum cart and bank card conditions so Wallet Matching works cleanly.</li>
              <li>No referral spam or affiliate links are accepted in code strings.</li>
            </ul>
          </div>

          <div className="card-surface rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
                <Users className="w-4 h-4 text-amber-500" />
                Recent Community Submissions
              </h2>
              <span className="font-mono text-xs text-[var(--text-muted)] tabular-nums">
                {communityCoupons.length}
              </span>
            </div>

            {communityCoupons.length > 0 ? (
              <div className="space-y-3">
                {communityCoupons.slice(0, 4).map((c) => (
                  <CouponCard key={c.id} coupon={c} compact />
                ))}
              </div>
            ) : (
              <p className="text-xs text-[var(--text-muted)] py-4 text-center">
                No community codes submitted yet in this session. Submit the first one using the form!
              </p>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
