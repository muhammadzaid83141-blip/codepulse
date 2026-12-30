'use client';

import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Lock,
  LogIn,
  Shield,
  Upload,
} from 'lucide-react';
import { useState } from 'react';
import { useApp } from '@/components/AppProvider';

const ADMIN_EMAIL = 'muhammadzaid83141@gmail.com';

const SAMPLE_RAW = `Swiggy: Flat ₹200 OFF above ₹699 with code FEST200 (HDFC Credit)
Flipkart: 15% off up to ₹1000 above ₹4000 code FKFEST15 (SBI Credit)
Zepto: Flat ₹75 Cashback above ₹399 with code PHONEPEZEP75 (PhonePe)`;

const SAMPLE_JSON = JSON.stringify(
  [
    {
      platform: 'Amazon India',
      domain: 'amazon.in',
      category: 'Shopping',
      code: 'AMZPRIME10',
      title: '10% Instant Discount up to ₹1,000',
      minOrder: 2000,
      paymentRequirement: 'ICICI Credit',
      expiryDate: '2027-02-28',
      stackable: true,
    },
  ],
  null,
  2,
);

interface IngestResult {
  summary: {
    received: number;
    added: number;
    updated: number;
    skipped: number;
    unparsed: number;
  };
  skipped?: Array<{ domain: string; code: string; reason: string }>;
  unparsedLines?: string[];
}

export default function AdminIngestPage() {
  const { user, signInWithGoogle, refreshCoupons, pushToast } = useApp();

  const [mode, setMode] = useState<'raw' | 'json'>('raw');
  const [feedName, setFeedName] = useState('admin-console');
  const [updateExisting, setUpdateExisting] = useState(false);
  const [rawText, setRawText] = useState(SAMPLE_RAW);
  const [jsonText, setJsonText] = useState(SAMPLE_JSON);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<IngestResult | null>(null);

  const isAdmin = Boolean(user && user.email === ADMIN_EMAIL);

  const handleIngest = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setResult(null);
    if (!user) return;

    let body: Record<string, unknown>;
    if (mode === 'raw') {
      if (!rawText.trim()) {
        setError('Paste at least one deal line to ingest.');
        return;
      }
      body = {
        feedName: feedName.trim() || 'admin-console',
        updateExisting,
        rawText,
      };
    } else {
      try {
        const parsed = JSON.parse(jsonText);
        if (!Array.isArray(parsed)) {
          setError('JSON payload must be an array of coupon objects.');
          return;
        }
        body = {
          feedName: feedName.trim() || 'admin-console',
          updateExisting,
          items: parsed,
        };
      } catch {
        setError('Invalid JSON syntax. Please check your array format.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const idToken = await user.getIdToken();
      const res = await fetch('/api/coupons/ingest', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || `Request failed (${res.status}).`);
        return;
      }
      setResult(data as IngestResult);
      await refreshCoupons();
      pushToast(
        `Ingested: ${data.summary.added} added, ${data.summary.updated} updated, ${data.summary.skipped} skipped`,
        'success',
      );
    } catch {
      setError('Network error while ingesting offers.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!user) {
    return (
      <div className="max-w-lg mx-auto card-surface rounded-2xl p-8 text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-[var(--surface-elevated)] border border-[var(--surface-border)] flex items-center justify-center mx-auto">
          <Lock className="w-5 h-5 text-emerald-500" />
        </div>
        <div className="space-y-1">
          <h1 className="text-xl font-semibold text-[var(--text-primary)]">
            Admin Deal Ingest Console
          </h1>
          <p className="text-xs text-[var(--text-secondary)]">
            Sign in with the verified workspace owner account to bulk-import promo feeds and affiliate snippets.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void signInWithGoogle()}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-sm font-semibold cursor-pointer"
        >
          <LogIn className="w-4 h-4" />
          Sign in with Google
        </button>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="max-w-lg mx-auto card-surface rounded-2xl p-8 text-center space-y-3">
        <div className="w-12 h-12 rounded-2xl bg-rose-500/12 border border-rose-500/25 flex items-center justify-center mx-auto">
          <Shield className="w-5 h-5 text-rose-500" />
        </div>
        <h1 className="text-xl font-semibold text-[var(--text-primary)]">
          Access Restricted
        </h1>
        <p className="text-xs text-[var(--text-secondary)]">
          Signed in as <strong className="font-mono">{user.email}</strong>. Bulk deal ingestion is limited to the verified admin account.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <section className="space-y-1.5">
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--text-primary)] flex items-center gap-2.5">
          <Shield className="w-6 h-6 text-emerald-500" />
          Admin Deal Ingest Console
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Paste unstructured deal lines or a structured JSON batch to parse, deduplicate by domain + code, and publish straight to the live catalog.
        </p>
      </section>

      <form onSubmit={handleIngest} className="card-surface rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="inline-flex rounded-xl p-1 bg-[var(--surface-elevated)] border border-[var(--surface-border)] self-start">
            <button
              type="button"
              onClick={() => setMode('raw')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                mode === 'raw'
                  ? 'bg-emerald-500 text-zinc-950'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              Raw Deal Text
            </button>
            <button
              type="button"
              onClick={() => setMode('json')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                mode === 'json'
                  ? 'bg-emerald-500 text-zinc-950'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              JSON Batch
            </button>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <input
              type="text"
              value={feedName}
              onChange={(e) => setFeedName(e.target.value)}
              placeholder="Feed tag"
              aria-label="Feed source name"
              className="w-36 rounded-lg px-2.5 py-1.5 text-xs font-mono bg-[var(--surface-elevated)] border border-[var(--surface-border)] text-[var(--text-primary)] focus:outline-none focus:border-emerald-500/60"
            />
            <label className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={updateExisting}
                onChange={(e) => setUpdateExisting(e.target.checked)}
                className="accent-emerald-500 w-3.5 h-3.5"
              />
              Update duplicates
            </label>
          </div>
        </div>

        {mode === 'raw' ? (
          <div className="space-y-1.5">
            <label htmlFor="raw-deal-input" className="text-xs font-medium text-[var(--text-secondary)]">
              One deal snippet per line
            </label>
            <textarea
              id="raw-deal-input"
              rows={8}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              className="w-full rounded-xl p-3.5 text-xs font-mono bg-[var(--surface-elevated)] border border-[var(--surface-border)] text-[var(--text-primary)] focus:outline-none focus:border-emerald-500/60 leading-relaxed"
            />
          </div>
        ) : (
          <div className="space-y-1.5">
            <label htmlFor="json-deal-input" className="text-xs font-medium text-[var(--text-secondary)]">
              JSON array of offer objects
            </label>
            <textarea
              id="json-deal-input"
              rows={10}
              value={jsonText}
              onChange={(e) => setJsonText(e.target.value)}
              className="w-full rounded-xl p-3.5 text-xs font-mono bg-[var(--surface-elevated)] border border-[var(--surface-border)] text-[var(--text-primary)] focus:outline-none focus:border-emerald-500/60 leading-relaxed"
            />
          </div>
        )}

        {error && (
          <div className="rounded-xl p-3 bg-rose-500/10 border border-rose-500/25 text-rose-600 dark:text-rose-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {result && (
          <div className="rounded-xl p-4 bg-emerald-500/10 border border-emerald-500/30 space-y-2 text-xs">
            <div className="flex items-center gap-2 font-semibold text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="w-4 h-4" />
              Ingestion Complete
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 font-mono tabular-nums">
              <div className="p-2 rounded-lg bg-[var(--surface-card)] border border-[var(--surface-border)]">
                <div className="text-[10px] text-[var(--text-muted)]">Received</div>
                <div className="text-sm font-bold text-[var(--text-primary)]">{result.summary.received}</div>
              </div>
              <div className="p-2 rounded-lg bg-[var(--surface-card)] border border-[var(--surface-border)]">
                <div className="text-[10px] text-[var(--text-muted)]">Added</div>
                <div className="text-sm font-bold text-emerald-600 dark:text-emerald-400">{result.summary.added}</div>
              </div>
              <div className="p-2 rounded-lg bg-[var(--surface-card)] border border-[var(--surface-border)]">
                <div className="text-[10px] text-[var(--text-muted)]">Updated</div>
                <div className="text-sm font-bold text-sky-600 dark:text-sky-400">{result.summary.updated}</div>
              </div>
              <div className="p-2 rounded-lg bg-[var(--surface-card)] border border-[var(--surface-border)]">
                <div className="text-[10px] text-[var(--text-muted)]">Skipped</div>
                <div className="text-sm font-bold text-amber-600 dark:text-amber-400">{result.summary.skipped}</div>
              </div>
              <div className="p-2 rounded-lg bg-[var(--surface-card)] border border-[var(--surface-border)]">
                <div className="text-[10px] text-[var(--text-muted)]">Unparsed</div>
                <div className="text-sm font-bold text-rose-600 dark:text-rose-400">{result.summary.unparsed}</div>
              </div>
            </div>
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-zinc-950 text-sm font-semibold cursor-pointer"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Ingesting...
              </>
            ) : (
              <>
                <Upload className="w-4 h-4" />
                Run Ingestion
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
