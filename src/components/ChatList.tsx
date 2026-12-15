import { useState } from 'react';
import { Flame, MessageSquare, Search, Send, Square } from 'lucide-react';
import { ago } from '../lib/time';
import { useStore } from '../store';
import Avatar from './Avatar';
import FriendsPanel from './FriendsPanel';

export default function ChatList({ onOpen, friendsOpen, onFriendsToggle }: { onOpen: (id: string) => void; friendsOpen: boolean; onFriendsToggle: () => void }) {
  const { friends, messages } = useStore();
  const [q, setQ] = useState('');
  const last = (id: string) => messages.filter(m => m.friendId === id).sort((a, b) => b.ts - a.ts)[0];
  const list = friends.filter(f => (f.name + f.username).toLowerCase().includes(q.toLowerCase())).sort((a, b) => (last(b.id)?.ts ?? 0) - (last(a.id)?.ts ?? 0));
  return (
    <div className="no-scrollbar h-full overflow-y-auto bg-white">
      <div className="sticky top-0 z-10 bg-white/95 px-4 pb-3 pt-4 backdrop-blur-xl">
        <div className="mb-3 flex items-center justify-between"><div><p className="text-[11px] font-black uppercase tracking-[.22em] text-violet-500">Flitz</p><h1 className="text-2xl font-black tracking-tight text-neutral-900">Chats</h1></div><span className="rounded-full bg-violet-100 px-3 py-1 text-xs font-extrabold text-violet-700">{friends.length} Freunde</span></div>
        <div className="flex items-center gap-2 rounded-2xl bg-neutral-100 px-4 py-3">
          <Search className="h-4 w-4 text-neutral-400" />
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="Chats durchsuchen" aria-label="Chats durchsuchen" className="w-full bg-transparent text-sm outline-none" />
        </div>
      </div>
      <FriendsPanel open={friendsOpen} onToggle={onFriendsToggle} />
      <ul className="pb-4">
        {list.map((f, i) => {
          const m = last(f.id);
          return (
            <li key={f.id} className="stagger" style={{ animationDelay: `${Math.min(i, 10) * 35}ms` }}>
              <button onClick={() => onOpen(f.id)} className="mx-2 flex w-[calc(100%-1rem)] items-center gap-3 rounded-2xl px-3 py-3 text-left transition hover:bg-neutral-50 active:bg-neutral-100">
                <Avatar f={f} size={54} />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-bold">{f.name}</div>
                  <div className="flex items-center gap-1.5 truncate text-sm text-neutral-500">
                    {f.newSnap ? <span className="flex items-center gap-1.5 font-semibold text-accent-red"><Square className="h-3.5 w-3.5 fill-current" />Neuer Snap</span>
                      : f.unread ? <span className="flex items-center gap-1.5 font-semibold text-accent-blue"><MessageSquare className="h-3.5 w-3.5 fill-current" />{f.unread} neue {f.unread === 1 ? 'Nachricht' : 'Nachrichten'}</span>
                      : m?.from === 'me' ? <span className="flex items-center gap-1.5 text-accent-purple"><Send className="h-3.5 w-3.5" />Gesendet</span>
                      : <span className="truncate">{m?.snap ? 'Snap' : m?.text ?? 'Tippe, um zu chatten'}</span>}
                    {m && <span className="shrink-0 text-neutral-400">· {ago(m.ts)}</span>}
                  </div>
                </div>
                {f.streak > 0 && <span className="flex items-center gap-0.5 text-sm font-extrabold text-orange-500"><Flame className="h-4 w-4 fill-current" />{f.streak}</span>}
              </button>
            </li>
          );
        })}
        {list.length === 0 && <p className="px-4 py-10 text-center text-sm text-neutral-400">{friends.length === 0 ? 'Noch keine Chats. Klappe oben „Freunde hinzufügen“ auf.' : 'Keine Chats gefunden.'}</p>}
      </ul>
    </div>
  );
}
