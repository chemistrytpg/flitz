import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, EyeOff, Flame, Image as ImageIcon, Send, Square } from 'lucide-react';
import { clock } from '../lib/time';
import { useStore } from '../store';
import type { Message } from '../types';
import Avatar from './Avatar';
import SnapFace from './SnapFace';
import SnapPeek from './SnapPeek';

export default function ChatWindow({ friendId, onBack }: { friendId: string; onBack: () => void }) {
  const s = useStore();
  const f = s.friends.find(x => x.id === friendId)!;
  const msgs = s.messages.filter(m => m.friendId === friendId).sort((a, b) => a.ts - b.ts);
  const [text, setText] = useState('');
  const [eph, setEph] = useState(true);
  const [peek, setPeek] = useState<Message | null>(null);
  const end = useRef<HTMLDivElement>(null);
  const isTyping = s.typing[friendId];

  useEffect(() => { s.setActiveChat(friendId); s.markRead(friendId); return () => s.setActiveChat(null); }, [friendId]);
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth' }); }, [msgs.length, isTyping]);

  const submit = () => { const t = text.trim(); if (!t) return; s.sendText(friendId, t); setText(''); };
  const closePeek = () => { if (peek?.ephemeral && peek.from === 'them') s.openSnap(peek.id); setPeek(null); };

  const bubble = (m: Message) => {
    const mine = m.from === 'me';
    if (!m.snap) return <div className={`max-w-[78%] rounded-2xl px-3.5 py-2 text-[15px] ${mine ? 'rounded-br-md bg-accent-blue text-white' : 'rounded-bl-md bg-neutral-100'}`}>{m.text}</div>;
    if (m.ephemeral) {
      if (mine) return <div className="flex items-center gap-2 rounded-xl border-2 border-accent-purple px-3 py-2 text-sm font-bold text-accent-purple"><Send className="h-4 w-4" />Snap gesendet</div>;
      if (m.opened) return <div className="flex items-center gap-2 rounded-xl border-2 border-neutral-300 px-3 py-2 text-sm font-bold text-neutral-400"><Square className="h-4 w-4" />Geöffnet</div>;
      return <button onClick={() => setPeek(m)} className="flex items-center gap-2 rounded-xl bg-accent-red px-3 py-2 text-sm font-bold text-white transition active:scale-95"><Square className="h-4 w-4 fill-current" />Tippen zum Ansehen</button>;
    }
    return <button onClick={() => setPeek(m)} aria-label="Snap ansehen"><SnapFace snap={m.snap} className="h-48 w-28 rounded-xl" emojiClass="text-5xl" /></button>;
  };

  return (
    <div className="absolute inset-0 z-30 flex animate-slide-in flex-col bg-white">
      <header className="flex items-center gap-3 border-b px-3 py-3">
        <button onClick={onBack} aria-label="Zurück" className="rounded-full p-1 hover:bg-neutral-100"><ChevronLeft /></button>
        <Avatar f={f} size={40} />
        <div className="min-w-0 flex-1"><div className="truncate font-extrabold">{f.name}</div><div className="text-xs text-neutral-400">@{f.username}</div></div>
        {f.streak > 0 && <span className="flex items-center gap-0.5 text-sm font-extrabold text-orange-500"><Flame className="h-4 w-4 fill-current" />{f.streak}</span>}
      </header>
      <div className="no-scrollbar flex-1 space-y-2 overflow-y-auto px-4 py-4">
        {msgs.map(m => (
          <div key={m.id} className={`flex flex-col ${m.from === 'me' ? 'items-end' : 'items-start'}`}>
            {bubble(m)}
            <span className="mt-0.5 text-[10px] text-neutral-400">{clock(m.ts)}</span>
          </div>
        ))}
        {isTyping && (
          <div className="flex w-14 items-center justify-center gap-1 rounded-2xl rounded-bl-md bg-neutral-100 py-3" aria-label={`${f.name} tippt`}>
            {[0, 150, 300].map(d => <span key={d} className="h-2 w-2 animate-bounce rounded-full bg-neutral-400" style={{ animationDelay: `${d}ms` }} />)}
          </div>
        )}
        <div ref={end} />
      </div>
      <div className="flex items-center gap-2 border-t px-3 py-3">
        <button disabled={!s.lastSnap} onClick={() => s.lastSnap && s.sendSnap([friendId], s.lastSnap, { ephemeral: eph, toStory: false })}
          aria-label="Letzten Snap senden" title={s.lastSnap ? 'Letzten Snap senden' : 'Noch kein Snap aufgenommen'} className="rounded-full bg-neutral-100 p-2.5 disabled:opacity-40"><ImageIcon className="h-5 w-5" /></button>
        <button onClick={() => setEph(e => !e)} aria-pressed={eph} aria-label="Nach dem Öffnen ausblenden" title="Nach dem Öffnen ausblenden"
          className={`rounded-full p-2.5 ${eph ? 'bg-accent-red text-white' : 'bg-neutral-100'}`}><EyeOff className="h-5 w-5" /></button>
        <input value={text} onChange={e => setText(e.target.value)} onKeyDown={e => e.key === 'Enter' && submit()} placeholder="Nachricht senden" className="min-w-0 flex-1 rounded-full bg-neutral-100 px-4 py-2.5 text-sm outline-none" />
        <button onClick={submit} aria-label="Senden" className="rounded-full bg-snap p-2.5"><Send className="h-5 w-5" /></button>
      </div>
      {peek?.snap && <SnapPeek snap={peek.snap} seconds={peek.ephemeral && peek.from === 'them' ? 6 : null} onClose={closePeek} />}
    </div>
  );
}
