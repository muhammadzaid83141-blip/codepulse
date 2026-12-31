'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Bookmark,
  CreditCard,
  Link2,
  LogIn,
  LogOut,
  Menu,
  Moon,
  Plus,
  Search,
  Shield,
  Store,
  Sun,
  User,
  Wallet,
  X,
  Zap,
} from 'lucide-react';
import { useState } from 'react';
import { useApp } from '@/components/AppProvider';

const ADMIN_EMAIL = 'muhammadzaid83141@gmail.com';

const NAV_ITEMS = [
  { href: '/', label: 'Explore', icon: Search },
  { href: '/stores', label: 'Stores', icon: Store },
  { href: '/analyze', label: 'URL Analyzer', icon: Link2 },
  { href: '/wallet', label: 'Wallet', icon: Wallet },
  { href: '/saved', label: 'Saved', icon: Bookmark },
  { href: '/profile', label: 'Profile', icon: User },
];

export function Navbar() {
  const pathname = usePathname();
  const {
    user,
    signInWithGoogle,
    signOutUser,
    theme,
    toggleTheme,
    wallet,
    savedIds,
    matchWalletOnly,
    toggleMatchWallet,
    openSubmitModal,
  } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems =
    user?.email === ADMIN_EMAIL
      ? [...NAV_ITEMS, { href: '/admin', label: 'Admin', icon: Shield }]
      : NAV_ITEMS;

  return (
    <header className="sticky top-0 z-40 glass-panel border-x-0 border-t-0">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        {/* Brand */}
        <Link href="/" className="flex items-center gap-2.5 shrink-0 group">
          <div className="w-8 h-8 rounded-lg bg-emerald-500 flex items-center justify-center shadow-sm shadow-emerald-500/25 group-hover:bg-emerald-400 transition-colors">
            <Zap className="w-4 h-4 text-zinc-950 fill-zinc-950" />
          </div>
          <div className="flex flex-col leading-none">
            <span className="font-semibold tracking-tight text-sm sm:text-base text-[var(--text-primary)]">
              CodePulse
            </span>
            <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400">
              LIVE VERIFIED
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-1" aria-label="Main navigation">
          {navItems.map(({ href, label, icon: Icon }) => {
            const active = pathname === href || (href === '/' && pathname.startsWith('/store/'));
            return (
              <Link
                key={href}
                href={href}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium flex items-center gap-1.5 transition-colors ${
                  active
                    ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-400'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-elevated)]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {label}
                {href === '/wallet' && wallet.length > 0 && (
                  <span className="ml-0.5 text-[10px] font-mono px-1.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 tabular-nums">
                    {wallet.length}
                  </span>
                )}
                {href === '/saved' && savedIds.length > 0 && (
                  <span className="ml-0.5 text-[10px] font-mono px-1.5 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 tabular-nums">
                    {savedIds.length}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Right Utility Controls */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Global Match My Wallet toggle */}
          <button
            type="button"
            onClick={toggleMatchWallet}
            aria-pressed={matchWalletOnly}
            title="Filter out bank & UPI offers you don't hold"
            className={`hidden xl:inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium border transition-all cursor-pointer ${
              matchWalletOnly
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                : 'bg-[var(--surface-elevated)] border-[var(--surface-border)] text-[var(--text-secondary)] hover:border-[var(--surface-border-strong)]'
            }`}
          >
            <CreditCard className="w-3.5 h-3.5" />
            <span>Match Wallet</span>
            <span
              className={`w-7 h-4 rounded-full p-0.5 flex items-center transition-colors ${
                matchWalletOnly ? 'bg-emerald-500 justify-end' : 'bg-zinc-400/40 dark:bg-zinc-700 justify-start'
              }`}
            >
              <span className="w-3 h-3 rounded-full bg-white shadow-xs" />
            </span>
          </button>

          {/* Quick Submit Trigger */}
          <button
            type="button"
            onClick={openSubmitModal}
            className="hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-500 text-zinc-950 hover:bg-emerald-400 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
            Add Code
          </button>

          {/* Auth Button */}
          {user ? (
            <button
              type="button"
              onClick={() => void signOutUser()}
              title={`Signed in as ${user.email} — click to sign out`}
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-[var(--surface-border)] bg-[var(--surface-elevated)] text-[var(--text-primary)] hover:border-rose-500/40 transition-colors cursor-pointer"
            >
              <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 font-mono text-[10px] font-bold flex items-center justify-center">
                {(user.displayName || user.email || 'U').slice(0, 1).toUpperCase()}
              </span>
              <LogOut className="w-3.5 h-3.5 text-[var(--text-muted)]" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-[var(--surface-border-strong)] bg-[var(--surface-elevated)] text-[var(--text-primary)] hover:border-emerald-500/50 transition-colors cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" />
              Sign in with Google
            </button>
          )}

          {/* Theme toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="p-2 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--surface-border-strong)] transition-colors cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {/* Mobile Drawer Trigger */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle menu"
            className="md:hidden p-2 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-elevated)] text-[var(--text-primary)] cursor-pointer"
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileOpen && (
        <div className="md:hidden border-t border-[var(--surface-border)] bg-[var(--surface-card)] px-4 py-3 space-y-2 animate-fade-up">
          <div className="grid grid-cols-2 gap-2">
            {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
              const active = pathname === href;
              return (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setMobileOpen(false)}
                  className={`px-3 py-2 rounded-lg text-sm font-medium flex items-center gap-2 border ${
                    active
                      ? 'bg-emerald-500/12 border-emerald-500/30 text-emerald-700 dark:text-emerald-400'
                      : 'border-[var(--surface-border)] text-[var(--text-secondary)]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {label}
                </Link>
              );
            })}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleMatchWallet}
              className={`flex-1 flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium border ${
                matchWalletOnly
                  ? 'bg-emerald-500/12 border-emerald-500/35 text-emerald-700 dark:text-emerald-300'
                  : 'border-[var(--surface-border)] text-[var(--text-secondary)]'
              }`}
            >
              <span className="flex items-center gap-2">
                <CreditCard className="w-3.5 h-3.5" />
                Match Wallet ({wallet.length})
              </span>
              <span className="font-mono">{matchWalletOnly ? 'ON' : 'OFF'}</span>
            </button>

            {user ? (
              <button
                type="button"
                onClick={() => void signOutUser()}
                className="px-3 py-2 rounded-lg text-xs font-medium border border-[var(--surface-border)] text-[var(--text-secondary)]"
              >
                Sign out
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void signInWithGoogle()}
                className="px-3 py-2 rounded-lg text-xs font-semibold bg-emerald-500 text-zinc-950"
              >
                Sign in
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
