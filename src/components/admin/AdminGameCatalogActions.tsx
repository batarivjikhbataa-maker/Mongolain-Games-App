import React, { useEffect, useMemo, useState } from 'react';
import { Plus, RefreshCw, Save, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { AdminAiResearchActions } from './AdminAiResearchActions';

type GameRow = {
  id: string;
  slug: string;
  title: string;
  title_mn: string | null;
  summary: string | null;
  summary_mn: string | null;
  platforms: string[] | null;
  genres: string[] | null;
  release_date: string | null;
  developer: string | null;
  publisher: string | null;
  official_url: string | null;
  store_url: string | null;
  cover_image_url: string | null;
  source_name: string | null;
  source_url: string | null;
  source_item_id: string;
  publication_status: string;
};

type Draft = Omit<GameRow, 'id' | 'publication_status'> & {
  title_mn: string;
  summary: string;
  summary_mn: string;
  platforms: string[];
  genres: string[];
  release_date: string;
  developer: string;
  publisher: string;
  official_url: string;
  store_url: string;
  cover_image_url: string;
  source_name: string;
  source_url: string;
  source_item_id: string;
};
const emptyDraft: Draft = {
  slug: '', title: '', title_mn: '', summary: '', summary_mn: '',
  platforms: [], genres: [], release_date: '', developer: '', publisher: '',
  official_url: '', store_url: '', cover_image_url: '', source_name: '', source_url: '', source_item_id: '',
};
const inputClass = 'h-10 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]';
const labelClass = 'space-y-1 text-xs font-medium text-[var(--text-secondary)]';

export function AdminGameCatalogActions({ canManage }: { canManage: boolean }) {
  const [rows, setRows] = useState<GameRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<'create' | 'update' | null>(null);
  const [selectedId, setSelectedId] = useState('');
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadGames = async () => {
    if (!supabase) { setError('Supabase холболт тохируулагдаагүй байна.'); setLoading(false); return; }
    setLoading(true);
    const { data, error: queryError } = await supabase.from('games')
      .select('id,slug,title,title_mn,summary,summary_mn,platforms,genres,release_date,developer,publisher,official_url,store_url,cover_image_url,source_name,source_url,source_item_id,publication_status')
      .order('title');
    if (queryError) setError(queryError.message);
    else {
      const result = (data ?? []) as GameRow[];
      setRows(result);
      if (!selectedId && result.length) setSelectedId(result[0].id);
    }
    setLoading(false);
  };

  useEffect(() => { void loadGames(); }, []);

  const selected = useMemo(() => rows.find((row) => row.id === selectedId), [rows, selectedId]);
  const openCreate = () => {
    setError(''); setNotice(''); setDraft(emptyDraft); setMode('create');
  };
  const openUpdate = () => {
    if (!selected) return;
    setError(''); setNotice('');
    const { id: _id, publication_status: _status, ...values } = selected;
    setDraft({
      ...emptyDraft, ...values,
      title_mn: values.title_mn ?? '',
      summary: values.summary ?? '',
      summary_mn: values.summary_mn ?? '',
      platforms: values.platforms ?? [],
      genres: values.genres ?? [],
      release_date: values.release_date ?? '',
      developer: values.developer ?? '',
      publisher: values.publisher ?? '',
      official_url: values.official_url ?? '',
      store_url: values.store_url ?? '',
      cover_image_url: values.cover_image_url ?? '',
      source_name: values.source_name ?? '',
      source_url: values.source_url ?? '',
      source_item_id: values.source_item_id ?? '',
    });
    setMode('update');
  };
  const setField = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((current) => ({ ...current, [key]: value }));

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!canManage || !supabase || !draft.title.trim() || !draft.source_url.trim() || !draft.source_name.trim()) return;
    if (!/^https:\/\//i.test(draft.source_url.trim())) { setError('Эх сурвалжийн холбоос HTTPS байх ёстой.'); return; }
    for (const url of [draft.official_url, draft.store_url, draft.cover_image_url]) {
      if (url && !/^https:\/\//i.test(url)) { setError('Вэбсайт, дэлгүүр, зурагны холбоос HTTPS байх ёстой.'); return; }
    }
    const slug = (draft.slug.trim() || draft.title.trim()).toLowerCase()
      .normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    if (!slug) { setError('Тоглоомын slug үүсгэж чадсангүй.'); return; }
    setSaving(true); setError(''); setNotice('');
    const payload = {
      ...draft,
      slug,
      title: draft.title.trim(),
      title_mn: draft.title_mn?.trim() || draft.title.trim(),
      summary: draft.summary?.trim() || '',
      summary_mn: draft.summary_mn?.trim() || draft.summary?.trim() || '',
      platforms: (draft.platforms ?? []).map((v) => v.trim()).filter(Boolean),
      genres: (draft.genres ?? []).map((v) => v.trim()).filter(Boolean),
      release_date: draft.release_date || null,
      developer: draft.developer?.trim() || '',
      publisher: draft.publisher?.trim() || '',
      official_url: draft.official_url?.trim() || '',
      store_url: draft.store_url?.trim() || '',
      cover_image_url: draft.cover_image_url?.trim() || '',
      source_name: draft.source_name.trim(),
      source_url: draft.source_url.trim(),
      source_item_id: draft.source_item_id.trim(),
      source_updated_at: new Date().toISOString(),
      verified_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    const result = mode === 'create'
      ? await supabase.from('games').insert({ ...payload, publication_status: 'draft' }).select('id').single()
      : await supabase.from('games').update(payload).eq('id', selectedId).select('id').single();
    if (result.error) setError(result.error.message);
    else {
      setNotice(mode === 'create' ? 'Шинэ тоглоом ноорогт хадгалагдлаа. Нийтлэхийн өмнө шалгана уу.' : 'Тоглоомын мэдээлэл шинэчлэгдлээ.');
      setMode(null);
      await loadGames();
    }
    setSaving(false);
  };

  return (
    <section className="space-y-4 rounded-xl border border-[var(--accent-border)] bg-[var(--bg-surface)] p-4 sm:p-5">
      <div>
        <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">Тоглоомын мэдээлэл удирдах</h3>
        <p className="mt-1 text-xs text-[var(--text-secondary)]">Шинэ тоглоом бүртгэх эсвэл эх сурвалжтай мэдээллийг засаж шинэчлэх.</p>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <button type="button" disabled={!canManage} onClick={openCreate} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 text-sm font-semibold text-white disabled:opacity-50">
          <Plus className="h-4 w-4" /> Шинэ тоглоом нэмэх
        </button>
        <button type="button" disabled={!canManage || !selected} onClick={openUpdate} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-4 text-sm font-semibold text-[var(--text-primary)] disabled:opacity-50">
          <RefreshCw className="h-4 w-4" /> Мэдээлэл шинэчлэх
        </button>
      </div>
      <AdminAiResearchActions selectedGame={selected ? { title: selected.title, title_mn: selected.title_mn } : null} existingGames={rows.map((row) => row.title)} canManage={canManage} />
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <label htmlFor="admin-game-select" className="text-xs text-[var(--text-secondary)]">Засах тоглоом</label>
        <select id="admin-game-select" value={selectedId} onChange={(event) => setSelectedId(event.target.value)} className={inputClass + ' sm:max-w-md'}>
          <option value="">Тоглоом сонгох</option>
          {rows.map((row) => <option key={row.id} value={row.id}>{row.title} · {row.publication_status}</option>)}
        </select>
        <button type="button" onClick={() => void loadGames()} disabled={loading} className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-[var(--border-hairline)] px-3 text-xs text-[var(--text-secondary)] disabled:opacity-50">
          <RefreshCw className={'h-3.5 w-3.5 ' + (loading ? 'animate-spin' : '')} /> Жагсаалт шинэчлэх
        </button>
      </div>
      {notice && <p role="status" className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-300">{notice}</p>}
      {error && <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-300">{error}</p>}
      {!canManage && <p className="text-xs text-[var(--text-muted)]">Тоглоомын мэдээлэл өөрчлөх эрх шаардлагатай.</p>}
      {mode && (
        <form onSubmit={save} className="space-y-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3 sm:p-4">
          <div className="flex items-center justify-between gap-2">
            <h4 className="font-semibold text-sm text-[var(--text-primary)]">{mode === 'create' ? 'Шинэ тоглоом бүртгэх' : 'Тоглоомын мэдээлэл засах'}</h4>
            <button type="button" onClick={() => setMode(null)} aria-label="Хаах" className="rounded-md p-2 text-[var(--text-secondary)]"><X className="h-4 w-4" /></button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className={labelClass}>Тоглоомын нэр *<input required maxLength={120} value={draft.title} onChange={(e) => setField('title', e.target.value)} className={inputClass} /></label>
            <label className={labelClass}>Монгол нэр<input maxLength={120} value={draft.title_mn ?? ''} onChange={(e) => setField('title_mn', e.target.value)} className={inputClass} /></label>
            <label className={labelClass}>Slug<input value={draft.slug} onChange={(e) => setField('slug', e.target.value)} placeholder="auto-generated" className={inputClass} /></label>
            <label className={labelClass}>Гарсан огноо<input type="date" value={draft.release_date ?? ''} onChange={(e) => setField('release_date', e.target.value)} className={inputClass} /></label>
            <label className={labelClass}>Хөгжүүлэгч<input value={draft.developer ?? ''} onChange={(e) => setField('developer', e.target.value)} className={inputClass} /></label>
            <label className={labelClass}>Нийтлэгч<input value={draft.publisher ?? ''} onChange={(e) => setField('publisher', e.target.value)} className={inputClass} /></label>
            <label className={labelClass}>Платформ (таслалаар)<input value={(draft.platforms ?? []).join(', ')} onChange={(e) => setField('platforms', e.target.value.split(',').map((v) => v.trim()).filter(Boolean))} placeholder="PC, PlayStation 5, iOS" className={inputClass} /></label>
            <label className={labelClass}>Төрөл (таслалаар)<input value={(draft.genres ?? []).join(', ')} onChange={(e) => setField('genres', e.target.value.split(',').map((v) => v.trim()).filter(Boolean))} placeholder="Action RPG, Open World" className={inputClass} /></label>
            <label className={labelClass}>Албан ёсны сайт<input type="url" value={draft.official_url ?? ''} onChange={(e) => setField('official_url', e.target.value)} placeholder="https://" className={inputClass} /></label>
            <label className={labelClass}>Дэлгүүрийн холбоос<input type="url" value={draft.store_url ?? ''} onChange={(e) => setField('store_url', e.target.value)} placeholder="https://" className={inputClass} /></label>
            <label className={labelClass}>Cover зурагны холбоос<input type="url" value={draft.cover_image_url ?? ''} onChange={(e) => setField('cover_image_url', e.target.value)} placeholder="https://" className={inputClass} /></label>
            <label className={labelClass}>Мэдээллийн эх сурвалжийн нэр *<input required value={draft.source_name ?? ''} onChange={(e) => setField('source_name', e.target.value)} placeholder="Official website / publisher" className={inputClass} /></label>
            <label className={labelClass}>Эх сурвалжийн бичлэгийн ID *<input required value={draft.source_item_id ?? ''} onChange={(e) => setField('source_item_id', e.target.value)} placeholder="official-game-id" className={inputClass} /></label>
            <label className={labelClass + ' sm:col-span-2'}>Мэдээллийн эх сурвалжийн URL *<input required type="url" value={draft.source_url ?? ''} onChange={(e) => setField('source_url', e.target.value)} placeholder="https://" className={inputClass} /></label>
            <label className={labelClass + ' sm:col-span-2'}>Товч тайлбар<input value={draft.summary ?? ''} onChange={(e) => setField('summary', e.target.value)} className={inputClass} /></label>
            <label className={labelClass + ' sm:col-span-2'}>Монгол тайлбар<input value={draft.summary_mn ?? ''} onChange={(e) => setField('summary_mn', e.target.value)} className={inputClass} /></label>
          </div>
          <div className="flex flex-wrap justify-end gap-2 border-t border-[var(--border-hairline)] pt-3">
            <button type="button" onClick={() => setMode(null)} className="min-h-10 rounded-lg border border-[var(--border-hairline)] px-4 text-xs font-semibold text-[var(--text-secondary)]">Болих</button>
            <button type="submit" disabled={saving || !draft.title.trim() || !draft.source_name?.trim() || !draft.source_url?.trim() || !draft.source_item_id?.trim()} className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 text-xs font-bold text-white disabled:opacity-50">
              <Save className="h-4 w-4" /> {saving ? 'Хадгалж байна…' : 'Хадгалах'}
            </button>
          </div>
        </form>
      )}
      {loading ? <p className="text-xs text-[var(--text-muted)]">Тоглоомын жагсаалт ачаалж байна…</p> : <p className="text-xs text-[var(--text-muted)]">Бүртгэлтэй тоглоом: {rows.length} · Нийтлэгдсэн: {rows.filter((row) => row.publication_status === 'published').length}</p>}
    </section>
  );
}
