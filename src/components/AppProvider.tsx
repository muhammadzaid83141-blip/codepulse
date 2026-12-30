'use client';

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import { ExternalLink, X } from 'lucide-react';
import { DEFAULT_WALLET_IDS } from '@/data/coupons';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
} from '@/lib/firebase-client';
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
  user: User | null;
  authLoading: boolean;
  signInWithGoogle: () => Promise<User | null>;
  signOutUser: () => Promise<void>;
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
  submitCoupon: (
    payload: NewCouponPayload,
  ) => Promise<{ ok: boolean; coupon?: CouponWithMeta; error?: string }>;
  refreshCoupons: () => Promise<void>;
  submitModalOpen: boolean;
  openSubmitModal: () => void;
  closeSubmitModal: () => void;
  pushToast: (text: string, tone?: 'success' | 'info' | 'error') => void;
}

const THEME_STORAGE_KEY = 'codepulse_theme';

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({
  initialCoupons,
  children,
}: {
  initialCoupons: CouponWithMeta[];
  children: React.ReactNode;
}) {
  const [coupons, setCoupons] = useState<CouponWithMeta[]>(initialCoupons);
  const [loading, setLoading] = useState(initialCoupons.length === 0);
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authFallbackUrl, setAuthFallbackUrl] = useState<string | null>(null);

  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [wallet, setWallet] = useState<PaymentInstrumentId[]>([...DEFAULT_WALLET_IDS]);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [matchWalletOnly, setMatchWalletOnlyState] = useState(false);
  const [userVotes, setUserVotes] = useState<Record<string, VoteType>>({});
  const [submitModalOpen, setSubmitModalOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const walletRef = useRef<PaymentInstrumentId[]>(wallet);
  const savedIdsRef = useRef<string[]>(savedIds);
  useEffect(() => {
    walletRef.current = wallet;
  }, [wallet]);
  useEffect(() => {
    savedIdsRef.current = savedIds;
  }, [savedIds]);

  const pushToast = useCallback(
    (text: string, tone: 'success' | 'info' | 'error' = 'success') => {
      const id = Date.now() + Math.floor(Math.random() * 1000);
      setToasts((prev) => [...prev.slice(-2), { id, text, tone }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3000);
    },
    [],
  );

  // Hydrate visual theme preference only
  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      try {
        const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
        if (savedTheme === 'light' || savedTheme === 'dark') {
          setTheme(savedTheme);
          document.documentElement.classList.toggle('dark', savedTheme === 'dark');
        }
      } catch {
        // ignore storage errors
      }
    });
    return () => window.cancelAnimationFrame(id);
  }, []);

  // Load live catalog from backend API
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
      pushToast('Could not refresh offers right now.', 'error');
    } finally {
      setLoading(false);
    }
  }, [pushToast]);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/coupons', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('Failed'))))
      .then((data) => {
        if (!cancelled && Array.isArray(data.coupons)) {
          setCoupons(data.coupons);
        }
      })
      .catch(() => {
        if (!cancelled) {
          pushToast('Could not refresh offers right now.', 'error');
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [pushToast]);

  // Scoped Firebase Auth + Firestore userPreferences + saved subcollection listeners
  useEffect(() => {
    let unsubPrefs: Unsubscribe | null = null;
    let unsubSaved: Unsubscribe | null = null;

    const unsubAuth = onAuthStateChanged(auth, (currentUser) => {
      unsubPrefs?.();
      unsubSaved?.();
      unsubPrefs = null;
      unsubSaved = null;
      setUser(currentUser);
      setAuthLoading(false);

      if (!currentUser) {
        setWallet([...DEFAULT_WALLET_IDS]);
        setSavedIds([]);
        setMatchWalletOnlyState(false);
        return;
      }

      setAuthFallbackUrl(null);
      const prefPath = `userPreferences/${currentUser.uid}`;
      const prefRef = doc(db, 'userPreferences', currentUser.uid);

      unsubPrefs = onSnapshot(
        prefRef,
        (snapshot) => {
          if (!snapshot.exists()) {
            return;
          }
          const data = snapshot.data();
          const nextWallet = Array.isArray(data.wallet)
            ? (data.wallet as PaymentInstrumentId[])
            : [...DEFAULT_WALLET_IDS];
          const nextMatch = Boolean(data.matchWalletOnly);

          setWallet(nextWallet);
          setMatchWalletOnlyState(nextMatch);

          window.dispatchEvent(
            new CustomEvent('codepulse:wallet-sync', {
              detail: { wallet: nextWallet, savedIds: savedIdsRef.current },
            }),
          );
        },
        (err) => {
          handleFirestoreError(err, OperationType.GET, prefPath);
        },
      );

      const savedPath = `userPreferences/${currentUser.uid}/saved`;
      const savedColRef = collection(db, 'userPreferences', currentUser.uid, 'saved');

      unsubSaved = onSnapshot(
        savedColRef,
        (snapshot) => {
          const ids = snapshot.docs.map((d) => d.id);
          setSavedIds(ids);

          window.dispatchEvent(
            new CustomEvent('codepulse:wallet-sync', {
              detail: { wallet: walletRef.current, savedIds: ids },
            }),
          );
        },
        (err) => {
          handleFirestoreError(err, OperationType.LIST, savedPath);
        },
      );
    });

    return () => {
      unsubPrefs?.();
      unsubSaved?.();
      unsubAuth();
    };
  }, []);

  const signInWithGoogle = useCallback(async (): Promise<User | null> => {
    const standaloneUrl = new URL(window.location.href);
    if (standaloneUrl.hostname === '127.0.0.1') {
      standaloneUrl.hostname = 'localhost';
      window.location.replace(standaloneUrl.toString());
      return null;
    }

    try {
      const provider = new GoogleAuthProvider();
      const cred = await signInWithPopup(auth, provider);
      setAuthFallbackUrl(null);
      pushToast(`Signed in as ${cred.user.displayName || cred.user.email}`, 'success');
      return cred.user;
    } catch (err: unknown) {
      const code =
        err && typeof err === 'object' && 'code' in err ? String((err as { code: unknown }).code) : '';
      if (
        window.self !== window.top ||
        code === 'auth/popup-blocked' ||
        code === 'auth/popup-closed-by-user' ||
        code === 'auth/cancelled-popup-request' ||
        code === 'auth/unauthorized-domain'
      ) {
        setAuthFallbackUrl(standaloneUrl.toString());
      }
      pushToast('Sign-in was cancelled or blocked by the browser.', 'info');
      return null;
    }
  }, [pushToast]);

  const signOutUser = useCallback(async () => {
    await signOut(auth);
    setUserVotes({});
    pushToast('Signed out', 'info');
  }, [pushToast]);

  const persistPreferences = useCallback(
    async (
      targetUser: User,
      next: {
        wallet: PaymentInstrumentId[];
        matchWalletOnly: boolean;
      },
    ) => {
      const prefPath = `userPreferences/${targetUser.uid}`;
      const cleanWallet = Array.from(new Set(next.wallet)).slice(0, 11);
      const payload = {
        ownerId: targetUser.uid,
        wallet: cleanWallet,
        matchWalletOnly: next.matchWalletOnly,
        updatedAt: serverTimestamp(),
      };
      try {
        await setDoc(doc(db, 'userPreferences', targetUser.uid), payload);
        window.dispatchEvent(
          new CustomEvent('codepulse:wallet-sync', {
            detail: { wallet: cleanWallet, savedIds: savedIdsRef.current },
          }),
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, prefPath);
      }
    },
    [],
  );

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      document.documentElement.classList.toggle('dark', next === 'dark');
      try {
        localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const toggleWalletItem = useCallback(
    (id: PaymentInstrumentId) => {
      void (async () => {
        const activeUser = auth.currentUser ?? (await signInWithGoogle());
        if (!activeUser) return;
        const nextWallet = wallet.includes(id)
          ? wallet.filter((item) => item !== id)
          : [...wallet, id];
        setWallet(nextWallet);
        await persistPreferences(activeUser, {
          wallet: nextWallet,
          matchWalletOnly,
        });
      })();
    },
    [wallet, matchWalletOnly, signInWithGoogle, persistPreferences],
  );

  const setWalletItems = useCallback(
    (ids: PaymentInstrumentId[]) => {
      void (async () => {
        const activeUser = auth.currentUser ?? (await signInWithGoogle());
        if (!activeUser) return;
        setWallet(ids);
        await persistPreferences(activeUser, {
          wallet: ids,
          matchWalletOnly,
        });
      })();
    },
    [matchWalletOnly, signInWithGoogle, persistPreferences],
  );

  const toggleSaved = useCallback(
    (id: string) => {
      void (async () => {
        const activeUser = auth.currentUser ?? (await signInWithGoogle());
        if (!activeUser) return;
        const exists = savedIds.includes(id);
        const docPath = `userPreferences/${activeUser.uid}/saved/${id}`;
        const savedDocRef = doc(db, 'userPreferences', activeUser.uid, 'saved', id);

        try {
          if (exists) {
            setSavedIds((prev) => prev.filter((item) => item !== id));
            await deleteDoc(savedDocRef);
            pushToast('Removed from Saved Codes', 'info');
          } else {
            setSavedIds((prev) => (prev.includes(id) ? prev : [id, ...prev]));
            await setDoc(savedDocRef, {
              ownerId: activeUser.uid,
              couponId: id,
              savedAt: serverTimestamp(),
            });
            pushToast('Saved to your account', 'success');
          }
        } catch (err) {
          handleFirestoreError(err, exists ? OperationType.DELETE : OperationType.CREATE, docPath);
        }
      })();
    },
    [savedIds, signInWithGoogle, pushToast],
  );

  const setMatchWalletOnly = useCallback(
    (value: boolean) => {
      setMatchWalletOnlyState(value);
      if (auth.currentUser) {
        void persistPreferences(auth.currentUser, {
          wallet,
          matchWalletOnly: value,
        });
      }
    },
    [wallet, persistPreferences],
  );

  const toggleMatchWallet = useCallback(() => {
    setMatchWalletOnlyState((prev) => {
      const next = !prev;
      if (auth.currentUser) {
        void persistPreferences(auth.currentUser, {
          wallet,
          matchWalletOnly: next,
        });
      }
      pushToast(
        next
          ? 'Wallet Match ON — showing only eligible offers'
          : 'Wallet Match OFF — showing all verified offers',
        'info',
      );
      return next;
    });
  }, [wallet, persistPreferences, pushToast]);

  const voteCoupon = useCallback(
    async (id: string, vote: VoteType): Promise<CouponWithMeta | null> => {
      const activeUser = auth.currentUser ?? (await signInWithGoogle());
      if (!activeUser) return null;

      try {
        const idToken = await activeUser.getIdToken();
        const res = await fetch('/api/coupons/vote', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({ id, vote }),
        });
        const data = await res.json();
        if (!res.ok || !data.coupon) {
          pushToast(data.error || 'Could not record vote.', 'error');
          return null;
        }
        setUserVotes((prev) => ({ ...prev, [id]: vote }));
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
      } catch {
        pushToast('Network error while recording vote.', 'error');
        return null;
      }
    },
    [signInWithGoogle, pushToast],
  );

  const submitCoupon = useCallback(
    async (
      payload: NewCouponPayload,
    ): Promise<{ ok: boolean; coupon?: CouponWithMeta; error?: string }> => {
      const activeUser = auth.currentUser ?? (await signInWithGoogle());
      if (!activeUser) {
        return { ok: false, error: 'Please sign in with Google to publish a code.' };
      }

      try {
        const idToken = await activeUser.getIdToken();
        const res = await fetch('/api/coupons', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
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
    [signInWithGoogle, pushToast],
  );

  const openSubmitModal = useCallback(() => setSubmitModalOpen(true), []);
  const closeSubmitModal = useCallback(() => setSubmitModalOpen(false), []);

  return (
    <AppContext.Provider
      value={{
        coupons,
        loading,
        user,
        authLoading,
        signInWithGoogle,
        signOutUser,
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
      {authFallbackUrl && (
        <div
          role="alert"
          className="bg-amber-500/15 border-b border-amber-500/30 text-amber-800 dark:text-amber-200 px-4 py-2 text-xs flex items-center justify-center gap-3 flex-wrap"
        >
          <span>Pop-up sign-in was blocked in this view.</span>
          <a
            href={authFallbackUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-semibold underline"
          >
            Open in Browser to Sign In
            <ExternalLink className="w-3 h-3" />
          </a>
          <button
            type="button"
            onClick={() => setAuthFallbackUrl(null)}
            aria-label="Dismiss sign-in notice"
            className="opacity-70 hover:opacity-100 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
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
