import { useEffect, useState } from 'react';
import { Ban, ChevronLeft, RefreshCw, Trash2, Check } from 'lucide-react';
import { ago } from '../lib/time';
import { cloud, type ReportRow } from '../services/cloud';

export default function AdminPanel({ onClose }: { onClose: () => void }) {
  const [rows, setRows] = useState<ReportRow[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const load = () => { setRows(null); cloud.listReports().then(setRows).catch(() => { setErr('Meldungen konnten nicht geladen werden.'); setRows([]); }); };
  useEffect(load, []);
  const act = async (id: string, a: 'dismiss' | 'ban' | 'delete_message') => {
    setBusy(id); const e = await cloud.resolve(id, a); setBusy(null);
    if (e) setErr(e); else setRows(r => r?.filter(x => x.id !== id) ?? null);
  };
  return (
    <div className="absolute inset-0 z-40 flex animate-slide-in flex-col bg-neutral-50">
      <header className="flex items-center gap-2 border-b bg-white px-3 py-3">
        <button onClick={onClose} aria-label="Zurück" className="rounded-full p-1 hover:bg-neutral-100"><ChevronLeft /></button>
        <h2 className="flex-1 text-lg font-extrabold">Moderation</h2>
        <button onClick={load} aria-label="Aktualisieren" className="rounded-full p-2 hover:bg-neutral-100"><RefreshCw className="h-5 w-5" /></button>
      </header>
      <div className="no-scrollbar flex-1 space-y-3 overflow-y-auto p-4">
        {err && <p className="rounded-xl bg-red-50 p-3 text-sm text-accent-red">{err}</p>}
        {rows === null && <p className="py-10 text-center text-sm text-neutral-400">Lade Meldungen …</p>}
        {rows?.length === 0 && !err && <p className="py-10 text-center text-neutral-500">Keine offenen Meldungen 🎉</p>}
        {rows?.map(r => (
          <article key={r.id} className="space-y-2 rounded-2xl bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between text-xs text-neutral-400">
              <span className="rounded-full bg-accent-red/10 px-2 py-0.5 font-bold text-accent-red">{r.reason}</span><span>{ago(Date.parse(r.created_at))}</span>
            </div>
            <p className="text-sm"><b>@{r.reporter?.username ?? '?'}</b> meldet <b>@{r.reported?.username ?? '?'}</b></p>
            {r.details && <p className="rounded-lg bg-neutral-100 p-2 text-sm">{r.details}</p>}
            {r.snapshot_text && <p className="rounded-lg border-l-4 border-accent-purple bg-neutral-50 p-2 text-sm">„{r.snapshot_text}“</p>}
            {r.snapshot_image && <img src={r.snapshot_image} alt="Gemeldeter Snap" className="h-40 rounded-lg object-cover" />}
            <div className="flex flex-wrap gap-2 pt-1">
              <button disabled={busy === r.id} onClick={() => act(r.id, 'dismiss')} className="flex items-center gap-1 rounded-full bg-neutral-100 px-3 py-1.5 text-sm font-bold"><Check className="h-4 w-4" />Verwerfen</button>
              {(r.message_id || r.discover_id) && <button disabled={busy === r.id} onClick={() => act(r.id, 'delete_message')} className="flex items-center gap-1 rounded-full bg-orange-100 px-3 py-1.5 text-sm font-bold text-orange-700"><Trash2 className="h-4 w-4" />Inhalt löschen</button>}
              <button disabled={busy === r.id} onClick={() => confirm(`@${r.reported?.username} sperren?`) && act(r.id, 'ban')} className="flex items-center gap-1 rounded-full bg-accent-red px-3 py-1.5 text-sm font-bold text-white"><Ban className="h-4 w-4" />Sperren</button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
