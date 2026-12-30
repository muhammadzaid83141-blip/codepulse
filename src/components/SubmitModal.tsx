'use client';

import { X } from 'lucide-react';
import { useEffect } from 'react';
import { useApp } from '@/components/AppProvider';
import { SubmitCouponForm } from '@/components/SubmitCouponForm';

export function SubmitModal() {
  const { submitModalOpen, closeSubmitModal } = useApp();

  useEffect(() => {
    if (!submitModalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeSubmitModal();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [submitModalOpen, closeSubmitModal]);

  if (!submitModalOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm animate-fade-up"
      role="dialog"
      aria-modal="true"
      aria-labelledby="submit-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeSubmitModal();
      }}
    >
      <div className="w-full max-w-xl rounded-2xl card-surface p-5 sm:p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4 pb-4 mb-4 border-b border-[var(--surface-border)]">
          <div>
            <h2 id="submit-modal-title" className="text-lg font-semibold text-[var(--text-primary)]">
              Submit a Promo Code
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              Appears immediately with a Community Submitted badge and neutral trust score.
            </p>
          </div>
          <button
            type="button"
            onClick={closeSubmitModal}
            aria-label="Close submit modal"
            className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-elevated)] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <SubmitCouponForm compact onSuccess={closeSubmitModal} />
      </div>
    </div>
  );
}
