import React, { useCallback, useEffect, useState } from 'react';
import { Bell, BookOpen, ClipboardList, Pencil, Plus, RefreshCw, Save, Trash2, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';

type Rule = { id: string; title: string; description: string; severity: 'low'|'medium'|'high'|'critical'; is_active: boolean };
type Announcement = { id: string; title: string; body: string; status: 'draft'|'published'|'archived'; source_url: string };
type RecordItem = { id: string; title: string; target_type: 'user'|'post'|'comment'|'listing'|'game'|'other'; target_id: string; reason: string; details: string; status: 'open'|'reviewing'|'resolved'|'dismissed' };
type Tab = 'rules'|'announcements'|'records';
type Draft = { title: string; description: string; severity: Rule['severity']; is_active: boolean; body: string; status: Announcement['status']; source_url: string; target_type: RecordItem['target_type']; target_id: string; reason: string; details: string; record_status: RecordItem['status'] };
const blank: Draft = { title:'', description:'', severity:'medium', is_active:true, body:'', status:'draft', source_url:'', target_type:'other', target_id:'', reason:'', details:'', record_status:'open' };
const field = 'h-10 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text-primary)]';
const label = 'block space-y-1 text-xs font-medium text-[var(--text-secondary)]';

export function AdminModerationContentManager({ canManageRules, canManageAnnouncements, canManageRecords }: { canManageRules: boolean; canManageAnnouncements: boolean; canManageRecords: boolean }) {
  const [tab,setTab]=useState<Tab>('rules');
  const [rules,setRules]=useState<Rule[]>([]);
  const [announcements,setAnnouncements]=useState<Announcement[]>([]);
  const [records,setRecords]=useState<RecordItem[]>([]);
  const [editing,setEditing]=useState<string|null>(null);
  const [draft,setDraft]=useState<Draft>(blank);
  const [loading,setLoading]=useState(false);
  const [saving,setSaving]=useState(false);
  const [error,setError]=useState('');
  const [notice,setNotice]=useState('');

  const load=useCallback(async()=>{
    if(!supabase){setError('Supabase холболт алга.');return;}
    setLoading(true);setError('');
    const [r,a,m]=await Promise.all([
      supabase.from('moderation_rules').select('id,title,description,severity,is_active').order('created_at',{ascending:false}),
      supabase.from('admin_announcements').select('id,title,body,status,source_url').order('created_at',{ascending:false}),
      supabase.from('moderation_records').select('id,title,target_type,target_id,reason,details,status').order('created_at',{ascending:false}),
    ]);
    const firstError=r.error||a.error||m.error;
    if(firstError)setError(firstError.message);
    else {setRules((r.data||[]) as Rule[]);setAnnouncements((a.data||[]) as Announcement[]);setRecords((m.data||[]) as RecordItem[]);}
    setLoading(false);
  },[]);
  useEffect(()=>{void load();},[load]);

  const startNew=()=>{setEditing('new');setDraft(blank);setError('');setNotice('');};
  const startEdit=(kind:Tab,item:Rule|Announcement|RecordItem)=>{
    setEditing(item.id);setError('');setNotice('');
    if(kind==='rules'){const x=item as Rule;setDraft({...blank,title:x.title,description:x.description,severity:x.severity,is_active:x.is_active});}
    if(kind==='announcements'){const x=item as Announcement;setDraft({...blank,title:x.title,body:x.body,status:x.status,source_url:x.source_url});}
    if(kind==='records'){const x=item as RecordItem;setDraft({...blank,title:x.title,target_type:x.target_type,target_id:x.target_id,reason:x.reason,details:x.details,record_status:x.status});}
  };
  const set=(key:keyof Draft,value:string|boolean)=>setDraft(old=>({...old,[key]:value}));
  const save=async(e:React.FormEvent)=>{
    e.preventDefault(); if(!supabase)return;
    const allowed=tab==='rules'?canManageRules:tab==='announcements'?canManageAnnouncements:canManageRecords;
    if(!allowed)return;
    setSaving(true);setError('');setNotice('');
    let result;
    if(tab==='rules'){
      const payload={title:draft.title.trim(),description:draft.description.trim(),severity:draft.severity,is_active:draft.is_active,updated_at:new Date().toISOString()};
      result=editing==='new'?await supabase.from('moderation_rules').insert(payload):await supabase.from('moderation_rules').update(payload).eq('id',editing);
    } else if(tab==='announcements'){
      if(draft.source_url&&!/^https:\/\//i.test(draft.source_url)){setError('Эх сурвалжийн холбоос HTTPS байх ёстой.');setSaving(false);return;}
      const payload={title:draft.title.trim(),body:draft.body.trim(),status:draft.status,source_url:draft.source_url.trim(),updated_at:new Date().toISOString()};
      result=editing==='new'?await supabase.from('admin_announcements').insert(payload):await supabase.from('admin_announcements').update(payload).eq('id',editing);
    } else {
      const payload={title:draft.title.trim(),target_type:draft.target_type,target_id:draft.target_id.trim(),reason:draft.reason.trim(),details:draft.details.trim(),status:draft.record_status,updated_at:new Date().toISOString()};
      result=editing==='new'?await supabase.from('moderation_records').insert(payload):await supabase.from('moderation_records').update(payload).eq('id',editing);
    }
    if(result.error)setError(result.error.message);
    else {setNotice('Мэдээлэл хадгалагдлаа.');setEditing(null);setDraft(blank);await load();}
    setSaving(false);
  };
  const remove=async(id:string)=>{
    if(!supabase||!window.confirm('Энэ бүртгэлийг устгах уу? Энэ үйлдлийг буцаах боломжгүй.'))return;
    const table=tab==='rules'?'moderation_rules':tab==='announcements'?'admin_announcements':'moderation_records';
    const {error:e}=await supabase.from(table).delete().eq('id',id);
    if(e)setError(e.message);else{setNotice('Бүртгэл устгагдлаа.');await load();}
  };
  const allowed=tab==='rules'?canManageRules:tab==='announcements'?canManageAnnouncements:canManageRecords;
  const items=tab==='rules'?rules:tab==='announcements'?announcements:records;
  return <section className="space-y-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-5">
    <div><h3 className="font-display text-lg font-semibold text-[var(--text-primary)]">Moderation Content Manager</h3><p className="mt-1 text-xs text-[var(--text-secondary)]">Дүрэм, зарлал болон зөрчлийн бүртгэлийг бодит сангаас удирдана.</p></div>
    <div className="flex flex-wrap gap-2">
      {([{id:'rules',name:'Модерацийн дүрэм',icon:BookOpen},{id:'announcements',name:'Мэдэгдэл, зарлал',icon:Bell},{id:'records',name:'Зөрчлийн бүртгэл',icon:ClipboardList}] as const).map(x=><button key={x.id} type="button" onClick={()=>{setTab(x.id);setEditing(null);setError('');}} className={'inline-flex min-h-10 items-center gap-2 rounded-lg border px-3 text-xs font-semibold '+(tab===x.id?'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-primary)]':'border-[var(--border-hairline)] text-[var(--text-secondary)]')}><x.icon className="h-4 w-4"/>{x.name}</button>)}
    </div>
    <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-xs text-[var(--text-muted)]">{items.length} бүртгэл</p><div className="flex gap-2"><button type="button" onClick={()=>void load()} disabled={loading} className="inline-flex min-h-9 items-center gap-2 rounded-lg border border-[var(--border-hairline)] px-3 text-xs text-[var(--text-secondary)]"><RefreshCw className={'h-3.5 w-3.5 '+(loading?'animate-spin':'')}/>Шинэчлэх</button>{allowed&&<button type="button" onClick={startNew} className="inline-flex min-h-9 items-center gap-2 rounded-lg bg-[var(--accent-primary)] px-3 text-xs font-semibold text-white"><Plus className="h-4 w-4"/>Шинээр нэмэх</button>}</div></div>
    {notice&&<p role="status" className="rounded-lg bg-emerald-500/10 p-3 text-xs text-emerald-300">{notice}</p>}{error&&<p role="alert" className="rounded-lg bg-red-500/10 p-3 text-xs text-red-300">{error}</p>}
    {editing!==null&&<form onSubmit={save} className="space-y-3 rounded-xl border border-[var(--accent-border)] bg-[var(--bg-elevated)] p-3 sm:p-4">
      <div className="flex items-center justify-between"><h4 className="text-sm font-semibold text-[var(--text-primary)]">{editing==='new'?'Шинэ бүртгэл':'Бүртгэл засах'}</h4><button type="button" onClick={()=>setEditing(null)} aria-label="Хаах"><X className="h-4 w-4"/></button></div>
      <label className={label}>Гарчиг *<input required maxLength={180} value={draft.title} onChange={e=>set('title',e.target.value)} className={field}/></label>
      {tab==='rules'&&<><label className={label}>Дүрмийн тайлбар<textarea required rows={3} value={draft.description} onChange={e=>set('description',e.target.value)} className={field+' h-auto py-2'}/></label><div className="grid gap-3 sm:grid-cols-2"><label className={label}>Ноцтой байдал<select value={draft.severity} onChange={e=>set('severity',e.target.value)} className={field}><option value="low">Бага</option><option value="medium">Дунд</option><option value="high">Өндөр</option><option value="critical">Ноцтой</option></select></label><label className="flex items-center gap-2 text-xs text-[var(--text-secondary)]"><input type="checkbox" checked={draft.is_active} onChange={e=>set('is_active',e.target.checked)}/>Идэвхтэй</label></div></>}
      {tab==='announcements'&&<><label className={label}>Мэдэгдлийн агуулга *<textarea required rows={5} value={draft.body} onChange={e=>set('body',e.target.value)} className={field+' h-auto py-2'}/></label><div className="grid gap-3 sm:grid-cols-2"><label className={label}>Төлөв<select value={draft.status} onChange={e=>set('status',e.target.value)} className={field}><option value="draft">Ноорог</option><option value="published">Нийтлэх</option><option value="archived">Архивлах</option></select></label><label className={label}>Эх сурвалж URL<input type="url" value={draft.source_url} onChange={e=>set('source_url',e.target.value)} className={field} placeholder="https://"/></label></div></>}
      {tab==='records'&&<><div className="grid gap-3 sm:grid-cols-2"><label className={label}>Зөрчлийн төрөл<select value={draft.target_type} onChange={e=>set('target_type',e.target.value)} className={field}><option value="user">Хэрэглэгч</option><option value="post">Нийтлэл</option><option value="comment">Сэтгэгдэл</option><option value="listing">Зарын жагсаалт</option><option value="game">Тоглоом</option><option value="other">Бусад</option></select></label><label className={label}>Холбогдох ID<input value={draft.target_id} onChange={e=>set('target_id',e.target.value)} className={field}/></label></div><label className={label}>Шалтгаан *<input required value={draft.reason} onChange={e=>set('reason',e.target.value)} className={field}/></label><label className={label}>Дэлгэрэнгүй<textarea rows={3} value={draft.details} onChange={e=>set('details',e.target.value)} className={field+' h-auto py-2'}/></label><label className={label}>Төлөв<select value={draft.record_status} onChange={e=>set('record_status',e.target.value)} className={field}><option value="open">Нээлттэй</option><option value="reviewing">Шалгаж байна</option><option value="resolved">Шийдвэрлэсэн</option><option value="dismissed">Хүчингүй</option></select></label></>}
      <div className="flex justify-end gap-2 border-t border-[var(--border-hairline)] pt-3"><button type="button" onClick={()=>setEditing(null)} className="rounded-lg border border-[var(--border-hairline)] px-4 py-2 text-xs">Болих</button><button disabled={saving} className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"><Save className="h-4 w-4"/>{saving?'Хадгалж байна…':'Хадгалах'}</button></div>
    </form>}
    {loading?<p className="text-xs text-[var(--text-muted)]">Ачаалж байна…</p>:items.length===0?<p className="rounded-lg border border-dashed border-[var(--border-hairline)] p-6 text-center text-xs text-[var(--text-muted)]">Одоогоор бүртгэл алга. Шинээр нэмэх товчоор эхлүүлнэ үү.</p>:<div className="space-y-2">{tab==='rules'?(rules.map(item=><article key={item.id} className="flex flex-col gap-3 rounded-lg border border-[var(--border-hairline)] p-3 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-sm font-semibold text-[var(--text-primary)]">{item.title}</p><p className="mt-1 text-xs text-[var(--text-secondary)]">{item.description}</p><p className="mt-1 text-[11px] text-[var(--text-muted)]">{item.severity} · {item.is_active?'Идэвхтэй':'Идэвхгүй'}</p></div><div className="flex gap-2">{canManageRules&&<><button type="button" onClick={()=>startEdit('rules',item)} className="rounded-md border border-[var(--border-hairline)] p-2"><Pencil className="h-4 w-4"/></button><button type="button" onClick={()=>void remove(item.id)} className="rounded-md border border-[var(--border-hairline)] p-2 text-red-400"><Trash2 className="h-4 w-4"/></button></>}</div></article>)):tab==='announcements'?(announcements.map(item=><article key={item.id} className="flex flex-col gap-3 rounded-lg border border-[var(--border-hairline)] p-3 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-sm font-semibold text-[var(--text-primary)]">{item.title}</p><p className="mt-1 whitespace-pre-wrap text-xs text-[var(--text-secondary)]">{item.body}</p><p className="mt-1 text-[11px] text-[var(--text-muted)]">{item.status}{item.source_url?' · '+item.source_url:''}</p></div><div className="flex gap-2">{canManageAnnouncements&&<><button type="button" onClick={()=>startEdit('announcements',item)} className="rounded-md border border-[var(--border-hairline)] p-2"><Pencil className="h-4 w-4"/></button><button type="button" onClick={()=>void remove(item.id)} className="rounded-md border border-[var(--border-hairline)] p-2 text-red-400"><Trash2 className="h-4 w-4"/></button></>}</div></article>)):records.map(item=><article key={item.id} className="flex flex-col gap-3 rounded-lg border border-[var(--border-hairline)] p-3 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-sm font-semibold text-[var(--text-primary)]">{item.title}</p><p className="mt-1 text-xs text-[var(--text-secondary)]">{item.reason} · {item.target_type} {item.target_id}</p><p className="mt-1 text-xs text-[var(--text-muted)]">{item.details}</p><p className="mt-1 text-[11px] text-[var(--text-muted)]">{item.status}</p></div><div className="flex gap-2">{canManageRecords&&<><button type="button" onClick={()=>startEdit('records',item)} className="rounded-md border border-[var(--border-hairline)] p-2"><Pencil className="h-4 w-4"/></button><button type="button" onClick={()=>void remove(item.id)} className="rounded-md border border-[var(--border-hairline)] p-2 text-red-400"><Trash2 className="h-4 w-4"/></button></>}</div></article>)}</div>}
  </section>;
}
