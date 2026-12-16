import { useEffect, useRef, useState } from 'react';
import { Ban, ChevronLeft, EyeOff, Flag, Flame, Image as ImageIcon, MoreVertical, Phone, Send, Square, Video } from 'lucide-react';
import { useCall } from '../call';
import { clock } from '../lib/time';
import { useStore } from '../store';
import type { Message } from '../types';
import Avatar from './Avatar';
import ReportModal from './ReportModal';
import SnapFace from './SnapFace';
import SnapPeek from './SnapPeek';

export default function ChatWindow({ friendId, onBack }: { friendId: string; onBack: () => void }) {
  const s = useStore();
  const call = useCall();
  const f = s.friends.find(x => x.id === friendId)!;
  const msgs = s.messages.filter(m => m.friendId === friendId).sort((a, b) => a.ts - b.ts);
  const [text, setText] = useState('');
  const [eph, setEph] = useState(true);
  const [peek, setPeek] = useState<Message | null>(null);
  const [menu, setMenu] = useState(false);
  const [report, setReport] = useState<{ msg?: Message } | null>(null);
  const list = useRef<HTMLDivElement>(null);
  const firstScroll = useRef(true);
  const isTyping = s.typing[friendId];

  useEffect(() => { s.setActiveChat(friendId); s.markRead(friendId); return () => s.setActiveChat(null); }, [friendId]);
  // Nur die Nachrichtenliste scrollen. scrollIntoView würde auch den äußeren Rahmen verschieben.
  useEffect(() => {
    const el = list.current; if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: firstScroll.current ? 'auto' : 'smooth' });
    firstScroll.current = false;
  }, [msgs.length, isTyping]);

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
      <header className="relative flex items-center gap-3 border-b px-3 py-3">
        <button onClick={onBack} aria-label="Zurück" className="rounded-full p-1 hover:bg-neutral-100"><ChevronLeft /></button>
        <Avatar f={f} size={40} />
        <div className="min-w-0 flex-1"><div className="truncate font-extrabold">{f.name}</div><div className="text-xs text-neutral-400">@{f.username}</div></div>
        {f.streak > 0 && <span className="flex items-center gap-0.5 text-sm font-extrabold text-orange-500"><Flame className="h-4 w-4 fill-current" />{f.streak}</span>}
        <button onClick={() => void call.start(f, false)} disabled={call.phase !== 'idle'} aria-label="Sprachanruf" className="rounded-full p-1.5 hover:bg-neutral-100 disabled:opacity-40"><Phone className="h-5 w-5" /></button>
        <button onClick={() => void call.start(f, true)} disabled={call.phase !== 'idle'} aria-label="Videoanruf" className="rounded-full p-1.5 hover:bg-neutral-100 disabled:opacity-40"><Video className="h-5 w-5" /></button>
        <button onClick={() => setMenu(v => !v)} aria-label="Mehr" className="rounded-full p-1.5 hover:bg-neutral-100"><MoreVertical className="h-5 w-5" /></button>
        {menu && (
          <div className="absolute right-3 top-14 z-10 w-52 animate-pop overflow-hidden rounded-2xl bg-white py-1 shadow-xl ring-1 ring-black/5">
            <button onClick={() => { setMenu(false); setReport({}); }} className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm font-semibold hover:bg-neutral-50"><Flag className="h-4 w-4" />Nutzer melden</button>
            <button onClick={() => { setMenu(false); if (confirm(`@${f.username} blockieren?`)) { s.blockUser(friendId); onBack(); } }} className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm font-semibold text-accent-red hover:bg-neutral-50"><Ban className="h-4 w-4" />Blockieren</button>
          </div>
        )}
      </header>
      <div ref={list} className="no-scrollbar flex-1 space-y-2 overflow-y-auto px-4 py-4">
        {msgs.map(m => (
          <div key={m.id} className={`flex flex-col ${m.from === 'me' ? 'items-end' : 'items-start'}`}>
            {bubble(m)}
            <span className="mt-0.5 flex items-center gap-1.5 text-[10px] text-neutral-400">{clock(m.ts)}
              {m.from === 'them' && <button onClick={() => setReport({ msg: m })} aria-label="Nachricht melden" className="rounded p-0.5 hover:text-accent-red"><Flag className="h-3 w-3" /></button>}
            </span>
          </div>
        ))}
        {isTyping && (
          <div className="flex w-14 items-center justify-center gap-1 rounded-2xl rounded-bl-md bg-neutral-100 py-3" aria-label={`${f.name} tippt`}>
            {[0, 150, 300].map(d => <span key={d} className="h-2 w-2 animate-bounce rounded-full bg-neutral-400" style={{ animationDelay: `${d}ms` }} />)}
          </div>
        )}
      </div>
      <div className="flex items-center gap-2 border-t px-3 py-3">
        <button disabled={!s.lastSnap} onClick={() => s.lastSnap && s.sendSnap([friendId], s.lastSnap, { ephemeral: eph, toStory: false })}
          aria-label="Letzten Snap senden" title={s.lastSnap ? 'Letzten Snap senden' : 'Noch kein Snap aufgenommen'} className="rounded-full bg-neutral-100 p-2.5 disabled:opacity-40"><ImageIcon className="h-5 w-5" /></button>
        <button onClick={() => setEph(e => !e)} aria-pressed={eph} aria-label="Nach dem Öffnen ausblenden" title="Nach dem Öffnen ausblenden"
          className={`rounded-full p-2.5 ${eph ? 'bg-accent-red text-white' : 'bg-neutral-100'}`}><EyeOff className="h-5 w-5" /></button>
        <input value={text} onChange={e => setText(e.target.value)} onKeyDown={e => e.key === 'Enter' && submit()} placeholder="Nachricht senden" maxLength={2000} enterKeyHint="send" autoComplete="off" className="min-w-0 flex-1 rounded-full bg-neutral-100 px-4 py-2.5 text-sm outline-none" />
        <button onClick={submit} aria-label="Senden" className="rounded-full bg-snap p-2.5"><Send className="h-5 w-5" /></button>
      </div>
      {report && <ReportModal friend={f} message={report.msg} onClose={() => setReport(null)} />}
      {peek?.snap && <SnapPeek snap={peek.snap} seconds={peek.ephemeral && peek.from === 'them' ? 6 : null} onClose={closePeek} />}
    </div>
  );
}
