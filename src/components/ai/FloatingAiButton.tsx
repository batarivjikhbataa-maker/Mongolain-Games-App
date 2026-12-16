import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Bot, BookOpen, Gamepad2, Home, MessageCircle, Newspaper, Send, ShoppingBag, Users, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getOrCreateGuestSessionId } from '../../lib/aiService';
import { supabase } from '../../lib/supabase';

type SiteMessage = { role: 'user' | 'assistant'; content: string };

const DESTINATIONS = [
  { page: 'home', label: 'Нүүр', icon: Home },
  { page: 'games', label: 'Тоглоом', icon: Gamepad2 },
  { page: 'genshin-builds', label: 'Guide / Build', icon: BookOpen },
  { page: 'community', label: 'Community', icon: Users },
  { page: 'marketplace', label: 'Marketplace', icon: ShoppingBag },
  { page: 'news', label: 'Мэдээ', icon: Newspaper },
] as const;

const PAGE_LABELS: Record<string, string> = {
  home: 'Нүүр хуудас', games: 'Тоглоомын сан', 'game-details': 'Тоглоомын дэлгэрэнгүй',
  'genshin-builds': 'Guide / Build', profile: 'Миний профайл', 'public-profile': 'Нийтийн профайл',
  leaderboard: 'Чансаа', statistics: 'Статистик', community: 'Community', marketplace: 'Marketplace',
  'post-listing': 'Зар оруулах', 'marketplace-requests': 'Тоглогчийн хүсэлт',
  'account-marketplace': 'Аккаунтын зах', 'mongol-ai': 'Mongol AI', news: 'Мэдээ',
  search: 'Хайлт', achievements: 'Амжилт', friends: 'Найзууд', notifications: 'Мэдэгдэл', admin: 'Админ самбар',
};

export function FloatingAiButton() {
  const { page, setPage, language, effectiveRole, isAuthenticated } = useApp();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [messages, setMessages] = useState<SiteMessage[]>([]);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [messages, sending]);

  const sendMessage = async (raw: string) => {
    const message = raw.trim();
    if (!message || sending) return;
    if (!supabase) { setError('AI серверийн холболт тохируулагдаагүй байна.'); return; }
    setError('');
    setInput('');
    setSending(true);
    const history = messages.slice(-8);
    setMessages((current) => [...current, { role: 'user', content: message }]);
    try {
      const guestSessionId = getOrCreateGuestSessionId();
      const { data, error: invokeError } = await supabase.functions.invoke('lore-ai', {
        body: { message, language, assistantMode: 'site', sitePage: page, guestSessionId, history },
        headers: !isAuthenticated ? { 'x-guest-session-id': guestSessionId } : undefined,
      });
      if (invokeError) throw invokeError;
      if (!data || typeof data.reply !== 'string' || !data.reply.trim()) throw new Error('Site AI хоосон хариу буцаалаа.');
      setMessages((current) => [...current, { role: 'assistant', content: data.reply }]);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Site AI-тай холбогдоход алдаа гарлаа.');
    } finally { setSending(false); }
  };

  const staff = ['owner', 'admin', 'editor', 'moderator'].includes(effectiveRole);
  const destinations = staff ? [...DESTINATIONS, { page: 'admin', label: 'Админ самбар', icon: Users }] : DESTINATIONS;

  return (
    <>
      {page !== 'mongol-ai' && (
        <button type="button" onClick={() => setOpen(true)} aria-label="Site AI туслах нээх"
          className="fixed bottom-5 right-4 z-30 inline-flex min-h-[52px] items-center gap-2.5 rounded-full border border-[var(--accent-border)] bg-[var(--accent-primary)] px-5 py-3 text-sm font-bold text-white shadow-xl ring-2 ring-white/15 transition-colors hover:bg-[var(--accent-hover)] sm:bottom-6 sm:right-6 sm:min-h-[48px] sm:ring-0">
          <Bot className="h-5 w-5 shrink-0" aria-hidden="true" /><span>Site AI</span>
        </button>
      )}
      {open && (
        <div className="fixed inset-0 z-[80] flex items-end justify-end bg-black/40 p-0 sm:p-5" onMouseDown={(e) => { if (e.target === e.currentTarget) setOpen(false); }}>
          <section role="dialog" aria-modal="true" aria-label="Site AI туслах"
            className="flex h-[92dvh] w-full max-w-[430px] flex-col overflow-hidden rounded-t-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] shadow-2xl sm:h-[min(760px,88dvh)] sm:rounded-2xl">
            <header className="flex items-center justify-between border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-3">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-primary)]"><Bot className="h-5 w-5" /></span>
                <div><h2 className="text-sm font-bold text-[var(--text-primary)]">Site AI туслах</h2><p className="text-[11px] text-[var(--text-muted)]">Одоогийн хэсэг: {PAGE_LABELS[page] ?? page}</p></div>
              </div>
              <button type="button" onClick={() => setOpen(false)} aria-label="Хаах" className="rounded-lg p-2 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"><X className="h-4 w-4" /></button>
            </header>
            <div className="border-b border-[var(--border-hairline)] px-3 py-3">
              <p className="mb-2 text-[11px] font-semibold text-[var(--text-secondary)]">Шууд нээх хэсэг</p>
              <div className="flex flex-wrap gap-2">{destinations.map(({ page: target, label, icon: Icon }) => (
                <button key={target} type="button" onClick={() => { setPage(target as typeof page); setOpen(false); }}
                  className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 text-[11px] font-medium text-[var(--text-secondary)] hover:border-[var(--accent-border)] hover:text-[var(--text-primary)]"><Icon className="h-3.5 w-3.5" />{label}</button>
              ))}</div>
            </div>
            <div className="flex-1 space-y-3 overflow-y-auto p-3">
              {messages.length === 0 && <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
                <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]"><MessageCircle className="h-4 w-4 text-[var(--accent-primary)]" />Сайн байна уу!</div>
                <p className="text-xs leading-relaxed text-[var(--text-secondary)]">Би Mongolain Games сайтын туслах. Цэс, тоглоомын сан, Community, Marketplace, бүртгэл болон сайтын боломжуудыг тайлбарлаж, зөв хэсэг рүү чиглүүлнэ.</p>
                <div className="mt-3 flex flex-wrap gap-2">{['Зар яаж оруулах вэ?', 'Community-д яаж нэгдэх вэ?', 'Guide / Build хаанаас үзэх вэ?'].map((q) => <button key={q} type="button" disabled={sending} onClick={() => void sendMessage(q)} className="rounded-lg bg-[var(--bg-elevated)] px-2.5 py-2 text-left text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)]">{q}</button>)}</div>
              </div>}
              {messages.map((m, i) => <div key={i} className={m.role === 'user' ? 'flex justify-end' : 'flex justify-start'}>
                <div className={m.role === 'user' ? 'max-w-[88%] rounded-2xl rounded-br-md bg-[var(--accent-primary)] px-3.5 py-2.5 text-xs leading-relaxed text-white' : 'max-w-[92%] rounded-2xl rounded-bl-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-xs leading-relaxed text-[var(--text-primary)]'}><p className="whitespace-pre-wrap">{m.content}</p></div>
              </div>)}
              {sending && <p className="text-xs text-[var(--text-muted)]">Site AI хариулт бэлдэж байна…</p>}<div ref={endRef} />
            </div>
            {error && <p role="alert" className="mx-3 mb-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-500">{error}</p>}
            <form onSubmit={(e) => { e.preventDefault(); void sendMessage(input); }} className="flex gap-2 border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3">
              <input value={input} onChange={(e) => setInput(e.target.value)} disabled={sending} maxLength={4000} placeholder="Сайтын талаар асуугаарай…" className="h-11 min-w-0 flex-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-border)]" />
              <button type="submit" disabled={sending || !input.trim()} aria-label="Илгээх" className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-primary)] text-white disabled:opacity-50"><Send className="h-4 w-4" /></button>
            </form>
            <footer className="flex items-center justify-between border-t border-[var(--border-hairline)] px-3 py-2">
              <span className="text-[10px] text-[var(--text-muted)]">Чухал үйлдлийг AI-ийн заавраар бус, сайтын бодит төлөвөөр баталгаажуулна уу.</span>
              <button type="button" onClick={() => { setOpen(false); setPage('mongol-ai'); }} className="inline-flex items-center gap-1 text-[10px] font-semibold text-[var(--accent-primary)]">Mongol AI <ArrowRight className="h-3 w-3" /></button>
            </footer>
          </section>
        </div>
      )}
    </>
  );
}
