import { useState } from 'react';
import { Flame, MessageSquare, Search, Send, Square, Users } from 'lucide-react';
import { ago } from '../lib/time';
import { useStore } from '../store';
import type { ChatGroup, Friend, Message } from '../types';
import Avatar from './Avatar';
import FriendsPanel from './FriendsPanel';
import GroupModal, { GroupAvatar } from './GroupModal';

interface Row { id: string; name: string; friend?: Friend; group?: ChatGroup; last?: Message; unread: number; newSnap: boolean; streak: number }

export default function ChatList({ onOpen, friendsOpen, onFriendsToggle }: { onOpen: (id: string) => void; friendsOpen: boolean; onFriendsToggle: () => void }) {
  const { friends, groups, messages } = useStore();
  const [q, setQ] = useState('');
  const [creating, setCreating] = useState(false);
  const last = (id: string) => messages.filter(m => m.friendId === id).sort((a, b) => b.ts - a.ts)[0];
  const friendRows: Row[] = friends.map(f => ({ id: f.id, name: f.name, friend: f, last: last(f.id), unread: f.unread, newSnap: f.newSnap, streak: f.streak }));
  const groupRows: Row[] = groups.map(g => ({ id: g.id, name: g.name, group: g, last: last(g.id), unread: g.unread ?? 0, newSnap: false, streak: 0 }));
  const rows: Row[] = [...friendRows, ...groupRows].filter(r => (r.name + (r.friend?.username ?? '')).toLowerCase().includes(q.toLowerCase())).sort((a, b) => (b.last?.ts ?? 0) - (a.last?.ts ?? 0));
  const preview = (r: Row) => {
    const m = r.last; if (!m) return 'Tippe, um zu chatten';
    const who = r.group && m.from === 'them' ? `${r.group.members.find(x => x.id === m.senderId)?.name.split(' ')[0] ?? ''}: ` : '';
    return who + (m.snap ? 'Snap' : m.media ? `📎 ${m.media.name}` : m.text ?? '');
  };
  return (
    <div className="no-scrollbar h-full overflow-y-auto bg-white">
      <div className="sticky top-0 z-10 bg-white/95 px-4 pb-3 pt-4 backdrop-blur-xl">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div><p className="text-[11px] font-black uppercase tracking-[.22em] text-violet-500">Flitz</p><h1 className="text-2xl font-black tracking-tight text-neutral-900">Chats</h1></div>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-violet-100 px-3 py-1.5 text-xs font-extrabold text-violet-700">{friends.length} Freunde</span>
            <button onClick={() => setCreating(true)} className="flex items-center gap-1 rounded-full bg-violet-600 px-3 py-1.5 text-xs font-extrabold text-white transition active:scale-95"><Users className="h-3.5 w-3.5" />Gruppe</button>
          </div>
        </div>
        <div className="flex items-center gap-2 rounded-2xl bg-neutral-100 px-4 py-3">
          <Search className="h-4 w-4 text-neutral-400" />
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="Chats durchsuchen" aria-label="Chats durchsuchen" className="w-full bg-transparent text-sm outline-none" />
        </div>
      </div>
      <FriendsPanel open={friendsOpen} onToggle={onFriendsToggle} />
      <ul className="pb-4">
        {rows.map((r, i) => {
          const m = r.last;
          return (
            <li key={r.id} className="stagger" style={{ animationDelay: `${Math.min(i, 10) * 35}ms` }}>
              <button onClick={() => onOpen(r.id)} className="mx-2 flex w-[calc(100%-1rem)] items-center gap-3 rounded-2xl px-3 py-3 text-left transition hover:bg-neutral-50 active:bg-neutral-100">
                {r.friend ? <Avatar f={r.friend} size={54} /> : <GroupAvatar name={r.name} size={54} />}
                <div className="min-w-0 flex-1">
                  <div className="truncate font-bold">{r.name}{r.group && <span className="ml-1.5 text-xs font-semibold text-neutral-400">· Gruppe</span>}</div>
                  <div className="flex items-center gap-1.5 truncate text-sm text-neutral-500">
                    {r.newSnap ? <span className="flex items-center gap-1.5 font-semibold text-accent-red"><Square className="h-3.5 w-3.5 fill-current" />Neuer Snap</span>
                      : r.unread ? <span className="flex items-center gap-1.5 font-semibold text-accent-blue"><MessageSquare className="h-3.5 w-3.5 fill-current" />{r.unread} neue {r.unread === 1 ? 'Nachricht' : 'Nachrichten'}</span>
                      : m?.from === 'me' ? <span className="flex items-center gap-1.5 text-accent-purple"><Send className="h-3.5 w-3.5" />Gesendet</span>
                      : <span className="truncate">{preview(r)}</span>}
                    {m && <span className="shrink-0 text-neutral-400">· {ago(m.ts)}</span>}
                  </div>
                </div>
                {r.streak > 0 && <span className="flex items-center gap-0.5 text-sm font-extrabold text-orange-500"><Flame className="h-4 w-4 fill-current" />{r.streak}</span>}
              </button>
            </li>
          );
        })}
        {rows.length === 0 && <p className="px-4 py-10 text-center text-sm text-neutral-400">{friends.length === 0 && groups.length === 0 ? 'Noch keine Chats. Klappe oben „Freunde hinzufügen“ auf.' : 'Keine Chats gefunden.'}</p>}
      </ul>
      {creating && <GroupModal onClose={() => setCreating(false)} />}
    </div>
  );
}
