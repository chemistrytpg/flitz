import { useEffect, useMemo, useState } from 'react';
import { ArrowDownLeft, Check, Search, UserPlus, Users, X } from 'lucide-react';
import { sb } from '../services/supabase';
import { useStore } from '../store';
import Avatar from './Avatar';
import type { Friend } from '../types';

type RequestRow = { id: string; sender_id: string; sender: { id: string; username: string; display_name: string | null; emoji: string; avatar_url?: string | null } };
export default function FriendsModal({ onClose }: { onClose: () => void }) {
  const { me, friends, searchUsers, reload } = useStore();
  const [query, setQuery] = useState(''); const [results, setResults] = useState<Friend[]>([]);
  const [suggestions, setSuggestions] = useState<Friend[]>([]); const [incoming, setIncoming] = useState<RequestRow[]>([]);
  const [busy, setBusy] = useState<string | null>(null); const [message, setMessage] = useState('');
  const friendIds = useMemo(() => new Set(friends.map(f => f.id)), [friends]);
  const load = async () => {
    if (!me) return;
    const [req, sug] = await Promise.all([
      sb.from('friend_requests').select('id,sender_id,sender:profiles!sender_id(id,username,display_name,emoji,avatar_url)').eq('receiver_id', me.id).eq('status', 'pending'),
      sb.rpc('suggest_friends', { limit_count: 8 }),
    ]);
    if (!req.error) setIncoming((req.data ?? []) as unknown as RequestRow[]);
    if (!sug.error) setSuggestions((sug.data ?? []).map((p: any) => ({ id: p.id, username: p.username, name: p.display_name || p.username, emoji: p.emoji, avatarUrl: p.avatar_url ?? null, color: '#A78BFA', streak: 0, unread: 0, newSnap: false })));
  };
  useEffect(() => { void load(); }, [me?.id]);
  useEffect(() => { let alive = true; const t = window.setTimeout(() => { if (query.trim().length >= 2) searchUsers(query.trim()).then(r => { if (alive) setResults(r); }); else setResults([]); }, 220); return () => { alive = false; window.clearTimeout(t); }; }, [query]);
  const send = async (f: Friend) => { setBusy(f.id); const { error } = await sb.rpc('send_friend_request', { target_id: f.id }); setBusy(null); setMessage(error ? error.message : `Anfrage an @${f.username} gesendet.`); if (!error) setResults(r => r.filter(x => x.id !== f.id)); };
  const respond = async (id: string, accept: boolean) => { setBusy(id); const { error } = await sb.rpc('respond_friend_request', { request_id: id, accept_request: accept }); setBusy(null); if (error) setMessage(error.message); else { setMessage(accept ? 'Freundschaft bestätigt.' : 'Anfrage abgelehnt.'); await load(); await reload(); } };
  const remove = async (f: Friend) => { if (!confirm(`@${f.username} wirklich aus deinen Freunden entfernen?`)) return; const { error } = await sb.rpc('remove_friend', { target_id: f.id }); setMessage(error ? error.message : `@${f.username} entfernt.`); if (!error) await reload(); };
  const visibleSuggestions = suggestions.filter(f => !friendIds.has(f.id));
  const PersonAvatar = ({ f }: { f: Friend }) => <Avatar f={f} size={44} />;
  return <div className="absolute inset-0 z-[55] flex items-end bg-black/60 backdrop-blur-sm md:items-center md:justify-center" onClick={onClose}>
    <div className="theme-panel max-h-[92%] w-full overflow-y-auto rounded-t-[30px] border border-white/10 p-5 shadow-2xl md:max-h-[84%] md:max-w-[480px] md:rounded-[30px]" onClick={e => e.stopPropagation()}>
      <div className="mb-5 flex items-center justify-between"><div><div className="flex items-center gap-2 text-xl font-black"><Users className="text-violet-500"/> Freunde</div><p className="text-xs text-[var(--muted)]">Finde Leute und verwalte deine Kontakte.</p></div><button onClick={onClose} aria-label="Schließen" className="rounded-full p-2 hover:bg-black/5 dark:hover:bg-white/10"><X/></button></div>
      <div className="relative mb-5"><Search className="absolute left-3 top-3 h-4 w-4 text-[var(--muted)]"/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Name oder @Benutzername suchen …" className="theme-input w-full rounded-2xl py-3.5 pl-10 pr-4 text-sm outline-none transition focus:ring-2 focus:ring-violet-500"/></div>
      {message && <p className="mb-4 rounded-xl bg-violet-500/10 px-3 py-2 text-sm text-violet-500">{message}</p>}
      {query.trim().length >= 2 && <section className="mb-6"><h3 className="mb-2 text-xs font-extrabold uppercase tracking-wider text-[var(--muted)]">Suchergebnisse</h3>{results.length ? results.map(f => <div key={f.id} className="flex items-center gap-3 py-2"><PersonAvatar f={f}/><div className="min-w-0 flex-1"><p className="truncate font-bold">{f.name}</p><p className="text-xs text-[var(--muted)]">@{f.username}</p></div><button disabled={busy === f.id || friendIds.has(f.id)} onClick={() => void send(f)} className="rounded-xl bg-violet-600 px-3 py-2 text-xs font-bold text-white disabled:opacity-40">{friendIds.has(f.id) ? 'Freund' : busy === f.id ? '…' : <><UserPlus className="mr-1 inline h-3.5 w-3.5"/>Hinzufügen</>}</button></div>) : <p className="py-3 text-sm text-[var(--muted)]">Keine passenden Nutzer gefunden.</p>}</section>}
      {incoming.length > 0 && <section className="mb-6"><h3 className="mb-2 flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[var(--muted)]"><ArrowDownLeft size={14}/> Eingehende Anfragen</h3>{incoming.map(r => <div key={r.id} className="flex items-center gap-3 py-2"><Avatar f={{ emoji: r.sender.emoji, avatarUrl: r.sender.avatar_url, color: '#A78BFA', name: r.sender.display_name || r.sender.username }} size={44} /><div className="min-w-0 flex-1"><p className="font-bold">{r.sender.display_name || r.sender.username}</p><p className="text-xs text-[var(--muted)]">@{r.sender.username}</p></div><button aria-label="Annehmen" disabled={busy === r.id} onClick={() => void respond(r.id, true)} className="rounded-xl bg-emerald-600 p-2 text-white"><Check size={17}/></button><button aria-label="Ablehnen" disabled={busy === r.id} onClick={() => void respond(r.id, false)} className="rounded-xl bg-black/5 p-2 dark:bg-white/10"><X size={17}/></button></div>)}</section>}
      {!query && <section className="mb-6"><h3 className="mb-2 text-xs font-extrabold uppercase tracking-wider text-[var(--muted)]">Vorgeschlagene Freunde</h3>{visibleSuggestions.length ? visibleSuggestions.map(f => <div key={f.id} className="flex items-center gap-3 py-2"><PersonAvatar f={f}/><div className="min-w-0 flex-1"><p className="truncate font-bold">{f.name}</p><p className="text-xs text-[var(--muted)]">@{f.username} · gemeinsame Kontakte</p></div><button onClick={() => void send(f)} disabled={busy === f.id} className="rounded-xl bg-violet-600 px-3 py-2 text-xs font-bold text-white">{busy === f.id ? '…' : 'Hinzufügen'}</button></div>) : <p className="py-3 text-sm text-[var(--muted)]">Aktuell keine Vorschläge. Suche nach einem Benutzernamen.</p>}</section>}
      <section><h3 className="mb-2 text-xs font-extrabold uppercase tracking-wider text-[var(--muted)]">Deine Freunde · {friends.length}</h3>{friends.length ? friends.map(f => <div key={f.id} className="flex items-center gap-3 py-2"><PersonAvatar f={f}/><div className="min-w-0 flex-1"><p className="truncate font-bold">{f.name}</p><p className="text-xs text-[var(--muted)]">@{f.username}</p></div><button onClick={() => void remove(f)} className="rounded-xl border border-[var(--line)] px-3 py-2 text-xs font-bold text-[var(--muted)]">Entfernen</button></div>) : <p className="py-3 text-sm text-[var(--muted)]">Noch keine Freunde hinzugefügt.</p>}</section>
    </div>
  </div>;
}
