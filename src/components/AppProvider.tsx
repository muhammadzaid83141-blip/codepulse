'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { DEFAULT_WALLET_IDS } from '@/data/coupons';
import type {
  CouponWithMeta,
  NewCouponPayload,
  PaymentInstrumentId,
  VoteType,
} from '@/types/coupon';

interface ToastMessage {
  id: number;
  text: string;
  tone: 'success' | 'info' | 'error';
}

interface AppContextValue {
  coupons: CouponWithMeta[];
  loading: boolean;
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  wallet: PaymentInstrumentId[];
  toggleWalletItem: (id: PaymentInstrumentId) => void;
  setWalletItems: (ids: PaymentInstrumentId[]) => void;
  savedIds: string[];
  toggleSaved: (id: string) => void;
  matchWalletOnly: boolean;
  setMatchWalletOnly: (value: boolean) => void;
  toggleMatchWallet: () => void;
  userVotes: Record<string, VoteType>;
  voteCoupon: (id: string, vote: VoteType) => Promise<CouponWithMeta | null>;
  submitCoupon: (payload: NewCouponPayload) => Promise<{ ok: boolean; coupon?: CouponWithMeta; error?: string }>;
  refreshCoupons: () => Promise<void>;
  submitModalOpen: boolean;
  openSubmitModal: () => void;
  closeSubmitModal: () => void;
  pushToast: (text: string, tone?: 'success' | 'info' | 'error') => void;
}

const STORAGE_KEYS = {
  theme: 'codepulse_theme',
  wallet: 'codepulse_wallet',
  saved: 'codepulse_saved',
  matchWallet: 'codepulse_match_wallet',
  votes: 'codepulse_user_votes',
};

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({
  initialCoupons,
  children,
}: {
  initialCoupons: CouponWithMeta[];
  children: React.ReactNode;
}) {
  const [coupons, setCoupons] = useState<CouponWithMeta[]>(initialCoupons);
  const [loading, setLoading] = useState(false);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [wallet, setWallet] = useState<PaymentInstrumentId[]>([...DEFAULT_WALLET_IDS]);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [matchWalletOnly, setMatchWalletOnlyState] = useState(false);
  const [userVotes, setUserVotes] = useState<Record<string, VoteType>>({});
  const [submitModalOpen, setSubmitModalOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [hydrated, setHydrated] = useState(false);

  const pushToast = useCallback(
    (text: string, tone: 'success' | 'info' | 'error' = 'success') => {
      const id = Date.now() + Math.floor(Math.random() * 1000);
      setToasts((prev) => [...prev.slice(-2), { id, text, tone }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 2800);
    },
    [],
  );

  // Hydrate client preferences from localStorage
  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem(STORAGE_KEYS.theme);
      if (savedTheme === 'light' || savedTheme === 'dark') {
        setTheme(savedTheme);
        document.documentElement.classList.toggle('dark', savedTheme === 'dark');
      }

      const savedWallet = localStorage.getItem(STORAGE_KEYS.wallet);
      if (savedWallet) {
        const parsed = JSON.parse(savedWallet);
        if (Array.isArray(parsed)) {
          setWallet(parsed as PaymentInstrumentId[]);
        }
      }

      const savedBookmarks = localStorage.getItem(STORAGE_KEYS.saved);
      if (savedBookmarks) {
        const parsed = JSON.parse(savedBookmarks);
        if (Array.isArray(parsed)) {
          setSavedIds(parsed as string[]);
        }
      }

      const savedMatch = localStorage.getItem(STORAGE_KEYS.matchWallet);
      if (savedMatch === 'true') {
        setMatchWalletOnlyState(true);
      }

      const savedVotes = localStorage.getItem(STORAGE_KEYS.votes);
      if (savedVotes) {
        const parsed = JSON.parse(savedVotes);
        if (parsed && typeof parsed === 'object') {
          setUserVotes(parsed as Record<string, VoteType>);
        }
      }
    } catch {
      // Ignore storage access errors in restricted environments
    } finally {
      setHydrated(true);
    }
  }, []);

  const refreshCoupons = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/coupons', { cache: 'no-store' });
      if (!res.ok) throw new Error('Failed to fetch coupons');
      const data = await res.json();
      if (Array.isArray(data.coupons)) {
        setCoupons(data.coupons);
      }
    } catch {
      pushToast('Could not refresh live codes. Showing cached feed.', 'error');
    } finally {
      setLoading(false);
    }
  }, [pushToast]);

  // Keep live feed synced with server on mount (in case community codes exist in API store)
  useEffect(() => {
    void refreshCoupons();
  }, [refreshCoupons]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEYS.wallet, JSON.stringify(wallet));
      window.dispatchEvent(new CustomEvent('codepulse:wallet-sync', { detail: { wallet, savedIds } }));
    } catch {
      // ignore
    }
  }, [wallet, savedIds, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEYS.saved, JSON.stringify(savedIds));
    } catch {
      // ignore
    }
  }, [savedIds, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEYS.matchWallet, String(matchWalletOnly));
    } catch {
      // ignore
    }
  }, [matchWalletOnly, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEYS.votes, JSON.stringify(userVotes));
    } catch {
      // ignore
    }
  }, [userVotes, hydrated]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      document.documentElement.classList.toggle('dark', next === 'dark');
      try {
        localStorage.setItem(STORAGE_KEYS.theme, next);
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const toggleWalletItem = useCallback((id: PaymentInstrumentId) => {
    setWallet((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  }, []);

  const setWalletItems = useCallback((ids: PaymentInstrumentId[]) => {
    setWallet(ids);
  }, []);

  const toggleSaved = useCallback(
    (id: string) => {
      setSavedIds((prev) => {
        const exists = prev.includes(id);
        pushToast(
          exists ? 'Removed from Saved Codes' : 'Saved to your bookmarks',
          exists ? 'info' : 'success',
        );
        return exists ? prev.filter((item) => item !== id) : [id, ...prev];
      });
    },
    [pushToast],
  );

  const setMatchWalletOnly = useCallback((value: boolean) => {
    setMatchWalletOnlyState(value);
  }, []);

  const toggleMatchWallet = useCallback(() => {
    setMatchWalletOnlyState((prev) => {
      const next = !prev;
      pushToast(
        next
          ? 'Wallet Match ON — showing only eligible offers'
          : 'Wallet Match OFF — showing all verified offers',
        'info',
      );
      return next;
    });
  }, [pushToast]);

  const voteCoupon = useCallback(
    async (id: string, vote: VoteType): Promise<CouponWithMeta | null> => {
      // Optimistically update local state immediately
      let optimistic: CouponWithMeta | null = null;
      setCoupons((prev) =>
        prev.map((c) => {
          if (c.id !== id) return c;
          const workedCount = vote === 'worked' ? c.workedCount + 1 : c.workedCount;
          const expiredCount = vote === 'expired' ? c.expiredCount + 1 : c.expiredCount;
          const totalVotes = workedCount + expiredCount;
          optimistic = {
            ...c,
            workedCount,
            expiredCount,
            totalVotes,
            successRate: totalVotes > 0 ? Math.round((workedCount / totalVotes) * 100) : null,
            lastVerifiedAt: vote === 'worked' ? new Date().toISOString() : c.lastVerifiedAt,
          };
          return optimistic;
        }),
      );
      setUserVotes((prev) => ({ ...prev, [id]: vote }));

      try {
        const res = await fetch('/api/coupons/vote', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id, vote }),
        });
        if (!res.ok) throw new Error('Vote request failed');
        const data = await res.json();
        if (data.coupon) {
          setCoupons((prev) =>
            prev.map((c) => (c.id === id ? (data.coupon as CouponWithMeta) : c)),
          );
          pushToast(
            vote === 'worked'
              ? `Marked worked — live score now ${data.coupon.successRate}%`
              : `Reported expired — updated score to ${data.coupon.successRate}%`,
            vote === 'worked' ? 'success' : 'info',
          );
          return data.coupon as CouponWithMeta;
        }
      } catch {
        pushToast('Vote saved locally', 'info');
      }
      return optimistic;
    },
    [pushToast],
  );

  const submitCoupon = useCallback(
    async (
      payload: NewCouponPayload,
    ): Promise<{ ok: boolean; coupon?: CouponWithMeta; error?: string }> => {
      try {
        const res = await fetch('/api/coupons', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          return { ok: false, error: data.error || 'Could not submit coupon.' };
        }
        const created = data.coupon as CouponWithMeta;
        setCoupons((prev) => [created, ...prev]);
        pushToast(`${created.code} added to the live feed!`, 'success');
        return { ok: true, coupon: created };
      } catch {
        return { ok: false, error: 'Network error while submitting coupon.' };
      }
    },
    [pushToast],
  );

  const openSubmitModal = useCallback(() => setSubmitModalOpen(true), []);
  const closeSubmitModal = useCallback(() => setSubmitModalOpen(false), []);

  return (
    <AppContext.Provider
      value={{
        coupons,
        loading,
        theme,
        toggleTheme,
        wallet,
        toggleWalletItem,
        setWalletItems,
        savedIds,
        toggleSaved,
        matchWalletOnly,
        setMatchWalletOnly,
        toggleMatchWallet,
        userVotes,
        voteCoupon,
        submitCoupon,
        refreshCoupons,
        submitModalOpen,
        openSubmitModal,
        closeSubmitModal,
        pushToast,
      }}
    >
      {children}
      {/* Toast Stack */}
      <div
        aria-live="polite"
        className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 pointer-events-none max-w-sm w-full px-4 sm:px-0"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`animate-fade-up pointer-events-auto rounded-xl px-4 py-2.5 text-xs font-medium shadow-lg border backdrop-blur-md flex items-center gap-2 ${
              toast.tone === 'success'
                ? 'bg-emerald-950/90 text-emerald-200 border-emerald-500/30'
                : toast.tone === 'error'
                  ? 'bg-rose-950/90 text-rose-200 border-rose-500/30'
                  : 'bg-zinc-900/90 text-zinc-100 border-white/15'
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                toast.tone === 'success'
                  ? 'bg-emerald-400'
                  : toast.tone === 'error'
                    ? 'bg-rose-400'
                    : 'bg-lime-400'
              }`}
            />
            <span>{toast.text}</span>
          </div>
        ))}
      </div>
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
