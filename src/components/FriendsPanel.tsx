import { useEffect, useState, type ReactNode } from 'react';
import { Check, ChevronDown, Search, UserMinus, UserPlus, X } from 'lucide-react';
import { toFriend, type P } from '../services/cloud';
import { sb } from '../services/supabase';
import { useStore } from '../store';
import type { Friend } from '../types';
import Avatar from './Avatar';

type Tab = 'search' | 'requests' | 'suggest' | 'friends';
interface Req { id: string; sender: P }

function Person({ f, sub, children }: { f: Friend; sub?: string; children?: ReactNode }) {
  return (
    <div className="flex items-center gap-3 py-2">
      <Avatar f={f} size={42} />
      <div className="min-w-0 flex-1"><p className="truncate text-sm font-bold">{f.name}</p><p className="truncate text-xs text-[var(--muted)]">@{f.username}{sub ? ` · ${sub}` : ''}</p></div>
      {children}
    </div>
  );
}
const btn = 'rounded-xl px-3 py-2 text-xs font-bold disabled:opacity-40';

export default function FriendsPanel({ open, onToggle }: { open: boolean; onToggle: () => void }) {
  const { me, friends, searchUsers, addCloudFriend, pendingRequests, reload } = useStore();
  const [tab, setTab] = useState<Tab>('search');
  const [q, setQ] = useState('');
  const [results, setResults] = useState<Friend[]>([]);
  const [incoming, setIncoming] = useState<Req[]>([]);
  const [sugg, setSugg] = useState<Friend[]>([]);
  const [sent, setSent] = useState<string[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [note, setNote] = useState<{ t: string; err: boolean } | null>(null);
  const ids = new Set(friends.map(f => f.id));

  const loadLists = async () => {
    const [rq, sg] = await Promise.all([
      sb.from('friend_requests').select('id,sender:profiles!sender_id(id,username,display_name,emoji,avatar_url,avatar_config)').eq('receiver_id', me.id).eq('status', 'pending'),
      sb.rpc('suggest_friends', { limit_count: 8 }),
    ]);
    if (!rq.error) setIncoming((rq.data ?? []) as unknown as Req[]);
    if (!sg.error) setSugg(((sg.data ?? []) as P[]).map(toFriend));
  };
  useEffect(() => { if (open) void loadLists(); }, [open, pendingRequests, friends.length]);
  useEffect(() => { if (open && pendingRequests > 0) setTab('requests'); }, [open]);
  useEffect(() => {
    if (!open || q.trim().length < 2) { setResults([]); return; }
    let alive = true; const t = setTimeout(() => searchUsers(q.trim()).then(r => { if (alive) setResults(r); }), 250);
    return () => { alive = false; clearTimeout(t); };
  }, [q, open]);

  const send = async (f: Friend) => {
    setBusy(f.id); const e = await addCloudFriend(f); setBusy(null);
    setNote(e ? { t: e, err: true } : { t: `Anfrage an @${f.username} gesendet.`, err: false });
    if (!e) setSent(s => [...s, f.id]);
  };
  const respond = async (id: string, ok: boolean) => {
    setBusy(id); const { error } = await sb.rpc('respond_friend_request', { request_id: id, accept_request: ok }); setBusy(null);
    if (error) setNote({ t: error.message, err: true }); else { setNote({ t: ok ? 'Freundschaft bestätigt.' : 'Anfrage abgelehnt.', err: false }); await reload(); }
  };
  const remove = async (f: Friend) => {
    if (!confirm(`@${f.username} aus deinen Freunden entfernen?`)) return;
    const { error } = await sb.rpc('remove_friend', { target_id: f.id });
    if (error) setNote({ t: error.message, err: true }); else { setNote({ t: `@${f.username} entfernt.`, err: false }); await reload(); }
  };
  const addBtn = (f: Friend) => ids.has(f.id) ? <span className="text-xs font-bold text-[var(--muted)]">Freund</span>
    : sent.includes(f.id) ? <span className="text-xs font-bold text-emerald-500">Angefragt</span>
    : <button disabled={busy === f.id} onClick={() => void send(f)} className={`${btn} bg-violet-600 text-white`}>{busy === f.id ? '…' : 'Anfragen'}</button>;

  const TABS: { id: Tab; label: string; n?: number }[] = [
    { id: 'search', label: 'Suchen' }, { id: 'requests', label: 'Anfragen', n: incoming.length },
    { id: 'suggest', label: 'Vorschläge' }, { id: 'friends', label: 'Freunde', n: friends.length },
  ];
  return (
    <div className="mx-4 mb-3 overflow-hidden rounded-3xl border border-[var(--line)] bg-white">
      <button onClick={onToggle} aria-expanded={open} className="flex w-full items-center gap-3 px-4 py-3 text-left">
        <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-fuchsia-500 text-white"><UserPlus size={19} /></span>
        <span className="flex-1"><span className="block text-sm font-extrabold">Freunde hinzufügen</span><span className="block text-xs text-[var(--muted)]">Suchen, Anfragen und Vorschläge</span></span>
        {pendingRequests > 0 && <span className="rounded-full bg-red-500 px-2 py-0.5 text-[11px] font-extrabold text-white">{pendingRequests}</span>}
        <ChevronDown size={18} className={`transition-transform duration-300 ${open ? 'rotate-180' : ''}`} />
      </button>
      <div className={`grid transition-[grid-template-rows] duration-300 ease-out ${open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
        <div className="overflow-hidden">
          <div className="px-4 pb-4">
            <div className="mb-3 flex gap-1 rounded-2xl bg-black/5 p-1 dark:bg-white/10" role="tablist">
              {TABS.map(t => (
                <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => { setTab(t.id); setNote(null); }} className={`flex-1 rounded-xl py-2 text-[11px] font-extrabold transition ${tab === t.id ? 'bg-violet-600 text-white shadow' : 'text-[var(--muted)]'}`}>{t.label}{t.n ? ` ${t.n}` : ''}</button>
              ))}
            </div>
            {note && <p role="status" className={`mb-2 rounded-xl px-3 py-2 text-xs font-semibold ${note.err ? 'bg-red-500/10 text-red-500' : 'bg-emerald-500/10 text-emerald-600'}`}>{note.t}</p>}
            {tab === 'search' && (
              <div>
                <div className="relative"><Search className="absolute left-3 top-3 h-4 w-4 text-[var(--muted)]" /><input value={q} onChange={e => setQ(e.target.value)} placeholder="Benutzername suchen …" aria-label="Nutzer suchen" className="theme-input w-full rounded-2xl py-3 pl-10 pr-4 text-sm outline-none focus:ring-2 focus:ring-violet-500" /></div>
                {q.trim().length >= 2 && (results.length ? results.map(f => <Person key={f.id} f={f}>{addBtn(f)}</Person>) : <p className="py-3 text-sm text-[var(--muted)]">Keine passenden Nutzer gefunden.</p>)}
              </div>
            )}
            {tab === 'requests' && (incoming.length ? incoming.map(r => { const f = toFriend(r.sender); return (
              <Person key={r.id} f={f}>
                <button aria-label="Annehmen" disabled={busy === r.id} onClick={() => void respond(r.id, true)} className={`${btn} bg-emerald-600 text-white`}><Check size={16} /></button>
                <button aria-label="Ablehnen" disabled={busy === r.id} onClick={() => void respond(r.id, false)} className={`${btn} bg-black/5 dark:bg-white/10`}><X size={16} /></button>
              </Person>); }) : <p className="py-3 text-sm text-[var(--muted)]">Keine offenen Anfragen.</p>)}
            {tab === 'suggest' && (sugg.filter(f => !ids.has(f.id)).length ? sugg.filter(f => !ids.has(f.id)).map(f => <Person key={f.id} f={f} sub="gemeinsame Freunde">{addBtn(f)}</Person>) : <p className="py-3 text-sm text-[var(--muted)]">Noch keine Vorschläge. Sie erscheinen, sobald du gemeinsame Freunde hast.</p>)}
            {tab === 'friends' && (friends.length ? friends.map(f => <Person key={f.id} f={f}><button aria-label={`@${f.username} entfernen`} onClick={() => void remove(f)} className={`${btn} border border-[var(--line)] text-[var(--muted)]`}><UserMinus size={16} /></button></Person>) : <p className="py-3 text-sm text-[var(--muted)]">Noch keine Freunde.</p>)}
          </div>
        </div>
      </div>
    </div>
  );
}
