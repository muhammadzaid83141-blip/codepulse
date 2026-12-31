'use client';

import {
  Bot,
  Check,
  Copy,
  ExternalLink,
  MessageCircle,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import type { ChatLink, ChatOfferCard, ChatResponse } from '@/lib/chat-engine';
import { useApp } from './AppProvider';

interface MessageItem {
  id: string;
  role: 'assistant' | 'user';
  text: string;
  offers?: ChatOfferCard[];
  links?: ChatLink[];
  suggestions?: string[];
}

const INITIAL_MESSAGE: MessageItem = {
  id: 'welcome',
  role: 'assistant',
  text:
    "Hi! I'm the **CodePulse Deal Assistant**. Ask me for real promo codes, bank/card offers, expiring deals, or how tracked cashback works — I only reply with **verified live offers** from our database.",
  suggestions: [
    'Best ixigo codes',
    'BookMyShow card offers',
    'EaseMyTrip bus or flight codes',
    'Offers expiring soon',
    'How does cashback work?',
  ],
};

function renderFormattedText(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={idx} className="font-semibold text-[var(--text-primary)]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code
          key={idx}
          className="rounded bg-emerald-500/10 px-1 py-0.5 font-mono text-[11px] text-emerald-500"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('*') && part.endsWith('*')) {
      return <em key={idx}>{part.slice(1, -1)}</em>;
    }
    return <span key={idx}>{part}</span>;
  });
}

export function DealChatbot() {
  const { wallet } = useApp();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [messages, setMessages] = useState<MessageItem[]>([INITIAL_MESSAGE]);
  const endRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const msgSeqRef = useRef(0);

  const nextMsgId = (prefix: string) => {
    msgSeqRef.current += 1;
    return `${prefix}_${msgSeqRef.current}`;
  };

  useEffect(() => {
    if (!open) return;
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
    inputRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, messages.length]);

  const sendMessage = async (rawText: string) => {
    const text = rawText.trim();
    if (!text || loading) return;

    const userMsg: MessageItem = {
      id: nextMsgId('u'),
      role: 'user',
      text,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text, walletIds: wallet }),
      });
      const data = (await res.json()) as ChatResponse & { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Could not reach assistant.');
      }

      const botMsg: MessageItem = {
        id: nextMsgId('a'),
        role: 'assistant',
        text: data.reply,
        offers: data.offers,
        links: data.links,
        suggestions: data.suggestions,
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: nextMsgId('err'),
          role: 'assistant',
          text: 'Sorry, I could not load live offers right now. Please try again in a moment.',
          suggestions: ['Best ixigo codes', 'Offers expiring soon'],
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async (offer: ChatOfferCard) => {
    if (offer.noCodeRequired) return;
    try {
      await navigator.clipboard.writeText(offer.code);
      setCopiedId(offer.id);
      window.setTimeout(() => setCopiedId((prev) => (prev === offer.id ? null : prev)), 1800);
    } catch {
      // Clipboard blocked in non-HTTPS or restricted iframe
    }
  };

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open CodePulse Deal Assistant"
          className="fixed bottom-5 right-5 z-40 flex items-center gap-2 rounded-full bg-emerald-500 px-4 py-3 text-sm font-semibold text-zinc-950 shadow-lg shadow-emerald-500/25 transition hover:bg-emerald-400 active:scale-95 cursor-pointer"
        >
          <MessageCircle className="h-4 w-4" />
          <span className="hidden sm:inline">Deal Assistant</span>
        </button>
      )}

      {open && (
        <section
          role="dialog"
          aria-label="CodePulse Deal Assistant"
          className="fixed bottom-4 right-4 z-50 flex h-[min(580px,calc(100vh-2rem))] w-[min(400px,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-[var(--surface-border)] bg-[var(--surface-card)] shadow-2xl backdrop-blur-xl"
        >
          <header className="flex items-center justify-between border-b border-[var(--surface-border)] bg-[var(--surface-muted)] px-4 py-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-500">
                <Bot className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-[var(--text-primary)] leading-tight">
                  CodePulse Assistant
                </h2>
                <p className="text-[11px] text-emerald-500 flex items-center gap-1">
                  <Sparkles className="h-3 w-3" />
                  Live verified offers only
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close Deal Assistant"
              className="rounded-lg p-1.5 text-[var(--text-muted)] transition hover:bg-black/10 hover:text-[var(--text-primary)] dark:hover:bg-white/10 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </header>

          <div className="flex-1 space-y-3 overflow-y-auto px-3.5 py-3 text-xs">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[92%] rounded-2xl px-3.5 py-2.5 leading-relaxed whitespace-pre-line ${
                    msg.role === 'user'
                      ? 'bg-emerald-500 text-zinc-950 font-medium rounded-br-sm'
                      : 'border border-[var(--surface-border)] bg-[var(--surface-muted)] text-[var(--text-secondary)] rounded-bl-sm'
                  }`}
                >
                  {msg.role === 'user' ? msg.text : renderFormattedText(msg.text)}
                </div>

                {msg.offers && msg.offers.length > 0 && (
                  <div className="mt-2 w-full space-y-2">
                    {msg.offers.map((offer) => {
                      const isCopied = copiedId === offer.id;
                      return (
                        <div
                          key={offer.id}
                          className="rounded-xl border border-[var(--surface-border)] bg-[var(--background)]/70 p-2.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-500">
                                <span>{offer.platform}</span>
                                <span className="text-[var(--text-muted)]">· Exp {offer.expiryDate}</span>
                              </div>
                              <p className="mt-0.5 text-xs font-medium text-[var(--text-primary)] line-clamp-2">
                                {offer.title}
                              </p>
                            </div>
                          </div>

                          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                            {offer.noCodeRequired ? (
                              <span className="rounded-md border border-dashed border-[var(--surface-border)] px-2 py-1 text-[10px] font-medium text-[var(--text-muted)]">
                                No code needed
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => void handleCopy(offer)}
                                className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 font-mono text-[11px] font-semibold transition cursor-pointer ${
                                  isCopied
                                    ? 'border-emerald-500 bg-emerald-500/20 text-emerald-400'
                                    : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20'
                                }`}
                              >
                                {isCopied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                                {isCopied ? 'Copied!' : offer.code}
                              </button>
                            )}

                            <div className="flex items-center gap-2 text-[10px]">
                              <Link
                                href={`/store/${offer.domain}`}
                                onClick={() => setOpen(false)}
                                className="text-[var(--text-muted)] hover:text-[var(--text-primary)] underline-offset-2 hover:underline"
                              >
                                Store
                              </Link>
                              {offer.sourceUrl && (
                                <a
                                  href={offer.sourceUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-0.5 text-emerald-500 hover:underline"
                                >
                                  Source
                                  <ExternalLink className="h-2.5 w-2.5" />
                                </a>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {msg.links && msg.links.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {msg.links.map((lnk) =>
                      lnk.external ? (
                        <a
                          key={lnk.href}
                          href={lnk.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-full border border-[var(--surface-border)] bg-[var(--background)] px-2.5 py-1 text-[11px] font-medium text-emerald-500 transition hover:border-emerald-500/50"
                        >
                          {lnk.label}
                          <ExternalLink className="h-2.5 w-2.5" />
                        </a>
                      ) : (
                        <Link
                          key={lnk.href}
                          href={lnk.href}
                          onClick={() => setOpen(false)}
                          className="inline-flex items-center gap-1 rounded-full border border-[var(--surface-border)] bg-[var(--background)] px-2.5 py-1 text-[11px] font-medium text-emerald-500 transition hover:border-emerald-500/50"
                        >
                          {lnk.label}
                        </Link>
                      ),
                    )}
                  </div>
                )}

                {msg.suggestions && msg.suggestions.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {msg.suggestions.map((sug) => (
                      <button
                        key={sug}
                        type="button"
                        disabled={loading}
                        onClick={() => void sendMessage(sug)}
                        className="rounded-full border border-[var(--surface-border)] bg-transparent px-2.5 py-1 text-[11px] text-[var(--text-secondary)] transition hover:border-emerald-500/50 hover:text-[var(--text-primary)] disabled:opacity-50 cursor-pointer"
                      >
                        {sug}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div className="flex items-center gap-2 text-[11px] text-[var(--text-muted)]">
                <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
                Checking live verified offers…
              </div>
            )}
            <div ref={endRef} />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage(input);
            }}
            className="flex items-center gap-2 border-t border-[var(--surface-border)] bg-[var(--surface-muted)] px-3 py-2.5"
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask for a store, card, or cashback…"
              maxLength={300}
              className="flex-1 rounded-xl border border-[var(--surface-border)] bg-[var(--background)] px-3 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-emerald-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={!input.trim() || loading}
              aria-label="Send message"
              className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500 text-zinc-950 transition hover:bg-emerald-400 disabled:opacity-40 cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </section>
      )}
    </>
  );
}
