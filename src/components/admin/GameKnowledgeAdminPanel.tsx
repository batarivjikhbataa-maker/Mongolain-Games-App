import React, { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Database, BookOpen, ShieldCheck, AlertCircle } from 'lucide-react';
import { supabase } from '../../lib/supabase';

type Counts = { total: number; published: number; drafts: number; steamTotal: number; steamApiConfigured: boolean };
type GameRow = { id: string; title: string; title_mn: string | null; platforms: string[] | null; publication_status: string; source_name: string | null; source_item_id: string | null };

export function GameKnowledgeAdminPanel() {
  const [counts, setCounts] = useState<Counts | null>(null);
  const [games, setGames] = useState<GameRow[]>([]);
  const [guideCount, setGuideCount] = useState(0);
  const [buildCount, setBuildCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [cursor, setCursor] = useState<number | null>(null);
  const [hasMore, setHasMore] = useState(false);

  const load = useCallback(async () => {
    if (!supabase) { setError('Supabase холболт тохируулаагүй байна.'); return; }
    setLoading(true); setError('');
    const [gameResult, guideResult, buildResult] = await Promise.all([
      supabase.from('games').select('id,title,title_mn,platforms,publication_status,source_name,source_item_id').order('title').limit(100),
      supabase.from('game_guides').select('id', { count: 'exact', head: true }),
      supabase.from('game_builds').select('id', { count: 'exact', head: true }),
    ]);
    if (gameResult.error) setError(gameResult.error.message);
    else setGames((gameResult.data ?? []) as GameRow[]);
    if (guideResult.error || buildResult.error) setError(guideResult.error?.message ?? buildResult.error?.message ?? '');
    setGuideCount(guideResult.count ?? 0);
    setBuildCount(buildResult.count ?? 0);
    setCounts((old) => ({
      total: gameResult.count ?? old?.total ?? (gameResult.data?.length ?? 0),
      published: (gameResult.data ?? []).filter((g) => g.publication_status === 'published').length,
      drafts: (gameResult.data ?? []).filter((g) => g.publication_status === 'draft').length,
      steamTotal: (gameResult.data ?? []).filter((g) => g.source_name === 'steam').length,
      steamApiConfigured: old?.steamApiConfigured ?? false,
    }));
    setLoading(false);
  }, []);

  const status = useCallback(async () => {
    if (!supabase) return;
    const { data, error: invokeError } = await supabase.functions.invoke('game-catalog-admin', { body: { action: 'status' } });
    if (invokeError) { setError(invokeError.message); return; }
    if (data?.error) { setError(data.error); return; }
    setCounts(data);
  }, []);

  useEffect(() => { void load(); void status(); }, [load, status]);

  const sync = async () => {
    if (!supabase || syncing) return;
    setSyncing(true); setError(''); setMessage('Steam Store каталогоос мэдээлэл татаж байна…');
    try {
      let nextCursor = cursor ?? 0;
      let totalImported = 0;
      let more = true;
      let page = 0;
      while (more && page < 5) {
        const { data, error: invokeError } = await supabase.functions.invoke('game-catalog-admin', {
          body: { action: 'sync_steam', lastAppId: nextCursor, pageSize: 1000 },
        });
        if (invokeError) throw new Error(invokeError.message);
        if (!data?.ok) throw new Error(data?.error ?? 'Steam импорт амжилтгүй.');
        totalImported += Number(data.imported ?? 0);
        more = Boolean(data.hasMore);
        nextCursor = Number(data.nextLastAppId ?? data.lastAppId ?? nextCursor);
        page += 1;
        setMessage(`Татсан: ${totalImported} · Хуудас: ${page}`);
      }
      setCursor(more ? nextCursor : null);
      setHasMore(more);
      setMessage(`Steam-ээс ${totalImported} тоглоом импортоллоо. Ноорог төлөвт хадгалсан.`);
      await load(); await status();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Импортын алдаа гарлаа.');
    } finally { setSyncing(false); }
  };

  const publish = async (id: string) => {
    if (!supabase) return;
    const { error: updateError } = await supabase.from('games').update({ publication_status: 'published', verified_at: new Date().toISOString() }).eq('id', id);
    if (updateError) setError(updateError.message);
    else { setMessage('Тоглоом нийтлэгдлээ.'); await load(); await status(); }
  };

  return <section className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h2 className="text-lg font-semibold text-[var(--text-primary)]">Тоглоомын бодит мэдээлэл</h2>
      <p className="mt-1 text-sm text-[var(--text-secondary)]">Steam каталог, Guide болон Build сангийн удирдлага.</p></div>
      <button type="button" onClick={() => { void load(); void status(); }} disabled={loading} className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-hairline)] px-3 py-2 text-sm"><RefreshCw className="h-4 w-4"/>Шинэчлэх</button>
    </div>
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
      {[['Нийт тоглоом',counts?.total ?? '—'],['Нийтэлсэн',counts?.published ?? '—'],['Ноорог',counts?.drafts ?? '—'],['Steam',counts?.steamTotal ?? '—'],['Guides', guideCount],['Builds', buildCount]].map(([label,value])=><div key={String(label)} className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4"><div className="text-xs text-[var(--text-muted)]">{label}</div><div className="mt-2 text-xl font-bold text-[var(--text-primary)]">{value}</div></div>)}
    </div>
    <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 space-y-3">
      <div className="flex items-center gap-2 font-semibold"><Database className="h-4 w-4"/>Steam Store импорт</div>
      <p className="text-sm text-[var(--text-secondary)]">Одоо байгаа серверийн STEAM_API_KEY-г ашиглана. Шинээр орж ирсэн тоглоом нийтлэгдэхгүй, эхлээд ноорогт хадгалагдана.</p>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={sync} disabled={syncing} className="rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{syncing ? 'Татаж байна…' : 'Steam каталогоос татах'}</button>
        {hasMore && <span className="text-xs text-[var(--text-muted)]">Дараагийн хуудсыг дахин татаж үргэлжлүүлнэ.</span>}
        {counts && <span className="text-xs text-[var(--text-muted)]">{counts.steamApiConfigured ? 'API түлхүүр серверт тохируулагдсан' : 'API түлхүүр илрээгүй'}</span>}
      </div>
      {message && <p className="text-sm text-[var(--status-success)]">{message}</p>}
      {error && <p className="flex items-center gap-2 text-sm text-[var(--status-danger)]"><AlertCircle className="h-4 w-4"/>{error}</p>}
    </div>
    <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 space-y-3">
      <div className="flex items-center gap-2 font-semibold"><BookOpen className="h-4 w-4"/>Guide & Build мэдээллийн сан</div>
      <p className="text-sm text-[var(--text-secondary)]">Тоглоом бүрт тусдаа guide болон build бүртгэнэ. Эх сурвалж, тоглоомын хувилбар, баталгаажуулалтын огноог хадгална.</p>
      <div className="grid gap-2 sm:grid-cols-2">
        <div className="rounded-lg bg-[var(--bg-elevated)] p-3"><div className="text-sm font-semibold">Guides</div><p className="mt-1 text-xs text-[var(--text-muted)]">Эхлэгчийн заавар · механик · даалгавар · стратеги</p></div>
        <div className="rounded-lg bg-[var(--bg-elevated)] p-3"><div className="text-sm font-semibold">Builds</div><p className="mt-1 text-xs text-[var(--text-muted)]">Дүр · зэвсэг · тоноглол · stat · багийн бүрдүүлэлт</p></div>
      </div>
      <p className="flex items-center gap-2 text-xs text-[var(--text-muted)]"><ShieldCheck className="h-4 w-4"/>Нийтлэхээс өмнө админ эх сурвалж, хувилбар, агуулгыг шалгана.</p>
    </div>
    <div className="overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
      <div className="border-b border-[var(--border-hairline)] p-4 font-semibold">Каталогийн жагсаалт (эхний 100)</div>
      {games.length ? <div className="divide-y divide-[var(--border-hairline)]">{games.map(game=><div key={game.id} className="flex flex-wrap items-center justify-between gap-3 p-3">
        <div><div className="font-medium text-sm text-[var(--text-primary)]">{game.title_mn || game.title}</div><div className="text-xs text-[var(--text-muted)]">{game.source_name || 'manual'} · {game.source_item_id || '—'} · {(game.platforms || []).join(', ')}</div></div>
        <div className="flex items-center gap-2"><span className="rounded-md bg-[var(--bg-elevated)] px-2 py-1 text-xs">{game.publication_status}</span>{game.publication_status === 'draft' && <button type="button" onClick={()=>void publish(game.id)} className="rounded-lg border border-[var(--border-hairline)] px-3 py-1.5 text-xs">Нийтлэх</button>}</div>
      </div>)}</div> : <p className="p-6 text-center text-sm text-[var(--text-muted)]">Каталог одоогоор хоосон байна. Steam импортыг эхлүүлнэ үү.</p>}
    </div>
  </section>;
}
