import React, { useState } from 'react';
import { BookOpen, ExternalLink, Loader2, RefreshCw, Search, ShieldCheck, Sparkles } from 'lucide-react';
import { supabase } from '../../lib/supabase';

type ResearchKind = 'verify_game' | 'discover_games' | 'discover_guides_builds';
type Citation = { title: string; url: string };

export function AdminAiResearchActions({
  selectedGame,
  existingGames,
  canManage,
}: {
  selectedGame?: { title: string; title_mn?: string | null } | null;
  existingGames: string[];
  canManage: boolean;
}) {
  const [kind, setKind] = useState<ResearchKind | null>(null);
  const [extraQuery, setExtraQuery] = useState('');
  const [answer, setAnswer] = useState('');
  const [citations, setCitations] = useState<Citation[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const run = async (nextKind: ResearchKind) => {
    if (!supabase || busy || !canManage) return;
    if (nextKind !== 'discover_games' && !selectedGame) {
      setError('Эхлээд шалгах тоглоомоо сонгоно уу.');
      return;
    }
    setKind(nextKind);
    setBusy(true);
    setError('');
    setAnswer('');
    setCitations([]);
    try {
      const { data, error: invokeError } = await supabase.functions.invoke('admin-ai-research', {
        body: {
          kind: nextKind,
          gameTitle: selectedGame?.title,
          extraQuery: extraQuery.trim(),
          existingGames: existingGames.slice(0, 150),
        },
      });
      if (invokeError) throw new Error(invokeError.message);
      if (!data?.ok || typeof data.answer !== 'string') throw new Error(data?.error || 'AI судалгааны хариу ирсэнгүй.');
      setAnswer(data.answer);
      setCitations(Array.isArray(data.citations) ? data.citations : []);
    } catch (cause) {
      const rawMessage = cause instanceof Error ? cause.message : '';
      const isConnectionFailure =
        /failed to send a request to the edge function|failed to fetch|networkerror|load failed/i.test(rawMessage);
      setError(
        isConnectionFailure
          ? 'Интернэт судалгааны серверт холбогдож чадсангүй. Холболтоо шалгаад дахин оролдоно уу.'
          : rawMessage || 'AI судалгааны алдаа гарлаа.',
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="space-y-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3 sm:p-4">
      <div className="flex items-center gap-2">
        <Sparkles className="h-4 w-4 text-[var(--accent-primary)]" />
        <h4 className="text-sm font-semibold text-[var(--text-primary)]">AI интернэт судалгаа</h4>
      </div>
      <p className="text-xs text-[var(--text-secondary)]">AI албан ёсны болон найдвартай эх сурвалжаас хайж, одоогийн каталогтой тулгана. Үр дүнг эх сурвалжтай нь харуулна.</p>
      <div className="grid gap-2 sm:grid-cols-3">
        <button type="button" disabled={!canManage || busy || !selectedGame} onClick={() => void run('verify_game')}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--text-primary)] disabled:opacity-40">
          {busy && kind === 'verify_game' ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
          Мэдээлэл шалгаж шинэчлэх
        </button>
        <button type="button" disabled={!canManage || busy} onClick={() => void run('discover_games')}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[var(--accent-primary)] px-3 text-xs font-semibold text-white disabled:opacity-40">
          {busy && kind === 'discover_games' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
          Шинэ тоглоом шалгаж нэмэх
        </button>
        <button type="button" disabled={!canManage || busy || !selectedGame} onClick={() => void run('discover_guides_builds')}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--text-primary)] disabled:opacity-40">
          {busy && kind === 'discover_guides_builds' ? <Loader2 className="h-4 w-4 animate-spin" /> : <BookOpen className="h-4 w-4" />}
          Шинэ Guide, Build мэдээлэл нэмэх
        </button>
      </div>
      <label className="block space-y-1 text-xs text-[var(--text-secondary)]">
        Нэмэлт хайлтын чиглэл (заавал биш)
        <input value={extraQuery} onChange={(event) => setExtraQuery(event.target.value)} maxLength={300}
          placeholder="Жишээ: шинэ patch, beginner guide, DPS build…" disabled={busy}
          className="h-10 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)]" />
      </label>
      {!canManage && <p className="text-xs text-[var(--status-danger)]">Судалгаа эхлүүлэхэд каталог удирдах эрх шаардлагатай.</p>}
      {error && <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-300">{error}</p>}
      {busy && <p className="text-xs text-[var(--text-muted)]">Интернэт эх сурвалжуудыг шалгаж байна…</p>}
      {answer && (
        <div className="space-y-3 rounded-lg border border-[var(--accent-border)] bg-[var(--bg-surface)] p-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--status-success)]"><ShieldCheck className="h-4 w-4" />Судалгааны үр дүн · автоматаар нийтлээгүй</div>
          <div className="whitespace-pre-wrap text-sm leading-6 text-[var(--text-primary)]">{answer}</div>
          {citations.length > 0 && <div className="border-t border-[var(--border-hairline)] pt-3">
            <p className="mb-2 text-xs font-semibold text-[var(--text-secondary)]">Ашигласан эх сурвалж</p>
            <ul className="space-y-1.5">{citations.map((citation) => <li key={citation.url}>
              <a href={citation.url} target="_blank" rel="noreferrer" className="inline-flex items-start gap-2 break-all text-xs text-[var(--accent-primary)] underline">
                <ExternalLink className="mt-0.5 h-3 w-3 shrink-0" />{citation.title}
              </a>
            </li>)}</ul>
          </div>}
          <p className="text-xs text-[var(--text-muted)]">AI зөвхөн санал гаргасан. Админ эх сурвалжийг шалгаж, одоо байгаа гараар оруулах хэсгээр баталгаажуулж хадгална.</p>
        </div>
      )}
    </section>
  );
}
