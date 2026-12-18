import { useEffect, useState } from 'react';
import { Ban, Check, ChevronLeft, ClipboardList, RefreshCw, Search, ShieldCheck, Trash2, TriangleAlert, Users } from 'lucide-react';
import { ago } from '../lib/time';
import { cloud, type AdminUser, type ModLog, type ReportRow } from '../services/cloud';
import Avatar from './Avatar';
import { useSignedUrl } from './MediaBubble';

type Tab = 'reports' | 'users' | 'log';
const DAYS = [{ v: '1', l: '1 Tag' }, { v: '7', l: '7 Tage' }, { v: '30', l: '30 Tage' }, { v: '', l: 'Dauerhaft' }];
const LABEL: Record<string, string> = { warn: 'Verwarnung', ban: 'Sperre', unban: 'Entsperrt', clear_warnings: 'Verwarnungen gelöscht', delete_content: 'Inhalt gelöscht', dismiss_report: 'Meldung verworfen' };
const pill = 'flex items-center gap-1 rounded-full px-3 py-1.5 text-sm font-bold disabled:opacity-40';

function ReasonForm({ mode, canDelete, busy, onSubmit, onCancel }: { mode: 'warn' | 'ban'; canDelete?: boolean; busy: boolean; onSubmit: (reason: string, days: number | null, del: boolean) => void; onCancel: () => void }) {
  const [reason, setReason] = useState('');
  const [days, setDays] = useState('7');
  const [del, setDel] = useState(false);
  return (
    <div className="space-y-2 rounded-xl bg-neutral-100 p-3">
      <textarea value={reason} onChange={e => setReason(e.target.value)} maxLength={500} rows={2} placeholder={mode === 'warn' ? 'Grund der Verwarnung (sieht der Nutzer)' : 'Grund der Sperre (sieht der Nutzer)'} aria-label="Grund" className="w-full resize-none rounded-lg bg-white p-2 text-sm outline-none focus:ring-2 focus:ring-violet-500" />
      {mode === 'ban' && (
        <label className="flex items-center gap-2 text-sm font-semibold">Dauer
          <select value={days} onChange={e => setDays(e.target.value)} className="rounded-lg bg-white px-2 py-1.5 text-sm">{DAYS.map(d => <option key={d.v} value={d.v}>{d.l}</option>)}</select>
        </label>
      )}
      {canDelete && <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={del} onChange={e => setDel(e.target.checked)} className="accent-violet-600" />Gemeldeten Inhalt auch löschen</label>}
      <div className="flex gap-2">
        <button disabled={busy || reason.trim().length < 3} onClick={() => onSubmit(reason.trim(), mode === 'ban' && days ? Number(days) : null, del)} className={`${pill} ${mode === 'ban' ? 'bg-red-600 text-white' : 'bg-amber-500 text-white'}`}>{mode === 'ban' ? 'Sperren' : 'Verwarnen'}</button>
        <button onClick={onCancel} className={`${pill} bg-white`}>Abbrechen</button>
      </div>
    </div>
  );
}

function AdminMedia({ path }: { path: string }) {
  const url = useSignedUrl(path);
  if (!url) return <p className="text-xs text-neutral-400">Datei wird geladen …</p>;
  if (/\.(jpe?g|png|webp|gif)$/i.test(path)) return <img src={url} alt="Gemeldete Datei" className="max-h-48 rounded-lg object-cover" />;
  if (/\.(mp4|webm|mov)$/i.test(path)) return <video src={url} controls playsInline className="max-h-48 rounded-lg" />;
  return <a href={url} target="_blank" rel="noopener noreferrer" className="text-sm font-bold text-violet-500 underline">Datei öffnen</a>;
}

function ReportsTab({ onError }: { onError: (e: string) => void }) {
  const [rows, setRows] = useState<ReportRow[] | null>(null);
  const [form, setForm] = useState<{ id: string; mode: 'warn' | 'ban' } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const load = () => { setRows(null); cloud.listReports().then(setRows).catch(() => { onError('Meldungen konnten nicht geladen werden.'); setRows([]); }); };
  useEffect(load, []);
  const run = async (r: ReportRow, act: 'dismiss' | 'none' | 'warn' | 'ban', note: string | null, days: number | null, del: boolean) => {
    setBusy(r.id); const e = await cloud.adminResolve(r.id, act, note, days, del); setBusy(null);
    if (e) onError(e); else { setRows(x => x?.filter(y => y.id !== r.id) ?? null); setForm(null); }
  };
  return (
    <div className="space-y-3">
      <button onClick={load} className={`${pill} bg-white shadow-sm`}><RefreshCw className="h-4 w-4" />Aktualisieren</button>
      {rows === null && <p className="py-10 text-center text-sm text-neutral-400">Lade Meldungen …</p>}
      {rows?.length === 0 && <p className="py-10 text-center text-neutral-500">Keine offenen Meldungen 🎉</p>}
      {rows?.map(r => {
        const content = !!(r.message_id || r.discover_id);
        return (
          <article key={r.id} className="space-y-2 rounded-2xl bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between text-xs text-neutral-400"><span className="rounded-full bg-red-500/10 px-2 py-0.5 font-bold text-red-500">{r.reason}</span><span>{ago(Date.parse(r.created_at))}</span></div>
            <p className="text-sm"><b>@{r.reporter?.username ?? '?'}</b> meldet <b>@{r.reported?.username ?? '?'}</b>{r.reported?.banned && <span className="ml-1 text-xs font-bold text-red-500">(bereits gesperrt)</span>}</p>
            {r.details && <p className="rounded-lg bg-neutral-100 p-2 text-sm">{r.details}</p>}
            {r.snapshot_text && <p className="rounded-lg border-l-4 border-violet-500 bg-neutral-50 p-2 text-sm">„{r.snapshot_text}“</p>}
            {r.snapshot_image && <img src={r.snapshot_image} alt="Gemeldeter Inhalt" className="h-40 rounded-lg object-cover" />}
            {r.snapshot_media && <AdminMedia path={r.snapshot_media} />}
            {form?.id === r.id
              ? <ReasonForm mode={form.mode} canDelete={content} busy={busy === r.id} onCancel={() => setForm(null)} onSubmit={(reason, days, del) => void run(r, form.mode, reason, days, del)} />
              : (
                <div className="flex flex-wrap gap-2 pt-1">
                  <button disabled={busy === r.id} onClick={() => void run(r, 'dismiss', null, null, false)} className={`${pill} bg-neutral-100`}><Check className="h-4 w-4" />Verwerfen</button>
                  {content && <button disabled={busy === r.id} onClick={() => void run(r, 'none', null, null, true)} className={`${pill} bg-orange-100 text-orange-700`}><Trash2 className="h-4 w-4" />Inhalt löschen</button>}
                  <button disabled={busy === r.id} onClick={() => setForm({ id: r.id, mode: 'warn' })} className={`${pill} bg-amber-100 text-amber-700`}><TriangleAlert className="h-4 w-4" />Verwarnen</button>
                  <button disabled={busy === r.id} onClick={() => setForm({ id: r.id, mode: 'ban' })} className={`${pill} bg-red-600 text-white`}><Ban className="h-4 w-4" />Sperren</button>
                </div>
              )}
          </article>
        );
      })}
    </div>
  );
}

function UsersTab({ onError }: { onError: (e: string) => void }) {
  const [q, setQ] = useState('');
  const [onlyBanned, setOnlyBanned] = useState(false);
  const [rows, setRows] = useState<AdminUser[] | null>(null);
  const [form, setForm] = useState<{ id: string; mode: 'warn' | 'ban' } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const load = () => cloud.adminSearch(q.trim(), onlyBanned).then(setRows).catch(() => { onError('Nutzer konnten nicht geladen werden.'); setRows([]); });
  useEffect(() => { const t = setTimeout(() => void load(), 250); return () => clearTimeout(t); }, [q, onlyBanned]);
  const act = async (id: string, fn: () => Promise<string | null>) => { setBusy(id); const e = await fn(); setBusy(null); if (e) onError(e); else { setForm(null); await load(); } };
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 rounded-2xl bg-white px-4 py-3 shadow-sm"><Search className="h-4 w-4 text-neutral-400" /><input value={q} onChange={e => setQ(e.target.value)} placeholder="Benutzername suchen" aria-label="Nutzer suchen" className="w-full bg-transparent text-sm outline-none" /></div>
      <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={onlyBanned} onChange={e => setOnlyBanned(e.target.checked)} className="accent-violet-600" />Nur gesperrte Nutzer</label>
      {rows === null && <p className="py-10 text-center text-sm text-neutral-400">Lade …</p>}
      {rows?.length === 0 && <p className="py-10 text-center text-neutral-500">Keine Nutzer gefunden.</p>}
      {rows?.map(u => (
        <article key={u.id} className="space-y-2 rounded-2xl bg-white p-4 shadow-sm">
          <div className="flex items-center gap-3">
            <Avatar f={{ emoji: u.emoji, avatarUrl: u.avatar_url, avatarConfig: u.avatar_config, color: '#ddd6fe' }} size={44} />
            <div className="min-w-0 flex-1">
              <p className="truncate font-bold">{u.display_name || u.username}</p>
              <p className="text-xs text-neutral-500">@{u.username} · seit {new Date(u.created_at).toLocaleDateString('de-DE')}</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5 text-xs font-bold">
            {u.role === 'admin' && <span className="rounded-full bg-violet-500/10 px-2 py-0.5 text-violet-600">Admin</span>}
            {u.banned && <span className="rounded-full bg-red-500/10 px-2 py-0.5 text-red-600">Gesperrt {u.banned_until ? `bis ${new Date(u.banned_until).toLocaleString('de-DE')}` : 'dauerhaft'}</span>}
            {u.warnings > 0 && <span className="rounded-full bg-amber-500/10 px-2 py-0.5 text-amber-600">{u.warnings} Verwarnung{u.warnings === 1 ? '' : 'en'}</span>}
          </div>
          {u.role !== 'admin' && (form?.id === u.id
            ? <ReasonForm mode={form.mode} busy={busy === u.id} onCancel={() => setForm(null)} onSubmit={(reason, days) => void act(u.id, () => (form.mode === 'warn' ? cloud.adminWarn(u.id, reason) : cloud.adminBan(u.id, reason, days)))} />
            : (
              <div className="flex flex-wrap gap-2">
                <button disabled={busy === u.id} onClick={() => setForm({ id: u.id, mode: 'warn' })} className={`${pill} bg-amber-100 text-amber-700`}><TriangleAlert className="h-4 w-4" />Verwarnen</button>
                {u.banned
                  ? <button disabled={busy === u.id} onClick={() => void act(u.id, () => cloud.adminUnban(u.id))} className={`${pill} bg-emerald-600 text-white`}><ShieldCheck className="h-4 w-4" />Entsperren</button>
                  : <button disabled={busy === u.id} onClick={() => setForm({ id: u.id, mode: 'ban' })} className={`${pill} bg-red-600 text-white`}><Ban className="h-4 w-4" />Sperren</button>}
                {u.warnings > 0 && <button disabled={busy === u.id} onClick={() => confirm('Alle Verwarnungen dieses Nutzers löschen?') && void act(u.id, () => cloud.adminClearWarnings(u.id))} className={`${pill} bg-neutral-100`}>Verwarnungen löschen</button>}
              </div>
            ))}
        </article>
      ))}
    </div>
  );
}

function LogTab({ onError }: { onError: (e: string) => void }) {
  const [rows, setRows] = useState<ModLog[] | null>(null);
  useEffect(() => { cloud.adminLog().then(setRows).catch(() => { onError('Protokoll konnte nicht geladen werden.'); setRows([]); }); }, []);
  return (
    <div className="space-y-2">
      {rows === null && <p className="py-10 text-center text-sm text-neutral-400">Lade …</p>}
      {rows?.length === 0 && <p className="py-10 text-center text-neutral-500">Noch keine Aktionen.</p>}
      {rows?.map((r, i) => (
        <div key={i} className="rounded-xl bg-white p-3 text-sm shadow-sm">
          <div className="flex justify-between text-xs text-neutral-400"><b className="text-neutral-700">{LABEL[r.action] ?? r.action}</b><span>{ago(Date.parse(r.created_at))}</span></div>
          <p>@{r.admin_name ?? '?'} → @{r.target_name ?? '?'}{r.ban_until && <span className="text-xs text-neutral-500"> (bis {new Date(r.ban_until).toLocaleString('de-DE')})</span>}</p>
          {r.reason && <p className="text-neutral-500">{r.reason}</p>}
        </div>
      ))}
    </div>
  );
}

export default function AdminPanel({ onClose }: { onClose: () => void }) {
  const [tab, setTab] = useState<Tab>('reports');
  const [err, setErr] = useState<string | null>(null);
  const tabs: { id: Tab; label: string; icon: typeof Users }[] = [{ id: 'reports', label: 'Meldungen', icon: ShieldCheck }, { id: 'users', label: 'Nutzer', icon: Users }, { id: 'log', label: 'Protokoll', icon: ClipboardList }];
  return (
    <div className="absolute inset-0 z-40 flex animate-slide-in flex-col bg-neutral-50">
      <header className="flex items-center gap-2 border-b bg-white px-3 py-3">
        <button onClick={onClose} aria-label="Zurück" className="rounded-full p-1 hover:bg-neutral-100"><ChevronLeft /></button>
        <h2 className="flex-1 text-lg font-extrabold">Moderation</h2>
      </header>
      <div className="flex gap-1 bg-white px-3 pb-2" role="tablist">
        {tabs.map(t => <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => { setTab(t.id); setErr(null); }} className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-extrabold ${tab === t.id ? 'bg-violet-600 text-white' : 'bg-neutral-100 text-neutral-500'}`}><t.icon className="h-3.5 w-3.5" />{t.label}</button>)}
      </div>
      <div className="no-scrollbar flex-1 space-y-3 overflow-y-auto p-4">
        {err && <p role="alert" onClick={() => setErr(null)} className="rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-600">{err}</p>}
        {tab === 'reports' && <ReportsTab onError={setErr} />}
        {tab === 'users' && <UsersTab onError={setErr} />}
        {tab === 'log' && <LogTab onError={setErr} />}
      </div>
    </div>
  );
}
