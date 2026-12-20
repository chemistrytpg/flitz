import { useEffect, useRef, useState } from 'react';
import { Ban, ChevronLeft, Copy, EyeOff, Flag, Flame, Image as ImageIcon, MoreHorizontal, MoreVertical, Paperclip, Phone, Send, Square, Trash2, Users, Video } from 'lucide-react';
import { useCall } from '../call';
import { clock } from '../lib/time';
import { useStore } from '../store';
import type { Friend, Message } from '../types';
import Avatar from './Avatar';
import GroupModal, { GroupAvatar } from './GroupModal';
import MediaBubble from './MediaBubble';
import ReportModal from './ReportModal';
import SnapFace from './SnapFace';
import SnapPeek from './SnapPeek';

export default function ChatWindow({ friendId, onBack }: { friendId: string; onBack: () => void }) {
  const s = useStore();
  const call = useCall();
  const group = s.groups.find(g => g.id === friendId);
  const f = group ? undefined : s.friends.find(x => x.id === friendId);
  const msgs = s.messages.filter(m => m.friendId === friendId).sort((a, b) => a.ts - b.ts);
  const [text, setText] = useState('');
  const [eph, setEph] = useState(true);
  const [peek, setPeek] = useState<Message | null>(null);
  const [menu, setMenu] = useState(false);
  const [info, setInfo] = useState(false);
  const [report, setReport] = useState<{ msg?: Message; target: Friend } | null>(null);
  const [uploading, setUploading] = useState(false);
  const [sel, setSel] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const list = useRef<HTMLDivElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const firstScroll = useRef(true);
  const isTyping = s.typing[friendId];
  const author = (m: Message): Friend | undefined => (group ? group.members.find(x => x.id === m.senderId) : f);

  useEffect(() => { s.setActiveChat(friendId); s.markRead(friendId); return () => s.setActiveChat(null); }, [friendId]);
  // Nur die Nachrichtenliste scrollen. scrollIntoView würde auch den äußeren Rahmen verschieben.
  useEffect(() => {
    const el = list.current; if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: firstScroll.current ? 'auto' : 'smooth' });
    firstScroll.current = false;
  }, [msgs.length, isTyping]);
  useEffect(() => { if (err) { const t = setTimeout(() => setErr(null), 5000); return () => clearTimeout(t); } }, [err]);

  if (!group && !f) return null;
  const submit = () => { const t = text.trim(); if (!t) return; s.sendText(friendId, t); setText(''); };
  const closePeek = () => { if (peek?.ephemeral && peek.from === 'them') s.openSnap(peek.id); setPeek(null); };
  const onFile = async (fl?: File) => {
    if (!fl) return;
    setUploading(true); setErr(null);
    const e = await s.sendMedia(friendId, fl);
    setUploading(false); if (e) setErr(e);
  };

  const sent = (m: Message) => /^[0-9a-f-]{36}$/i.test(m.id);
  const remove = async (m: Message, scope: 'all' | 'me') => {
    setSel(null);
    if (scope === 'all' && !confirm('Nachricht für alle löschen? Das kann nicht rückgängig gemacht werden.')) return;
    const e = await s.deleteMessage(m.id, scope); if (e) setErr(e);
  };
  const bubble = (m: Message) => {
    const mine = m.from === 'me';
    if (m.media) return <MediaBubble media={m.media} />;
    if (!m.snap) return <div className={`max-w-[78%] whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2 text-[15px] ${mine ? 'rounded-br-md bg-accent-blue text-white' : 'rounded-bl-md bg-neutral-100'}`}>{m.text}</div>;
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
        {group ? (
          <>
            <button onClick={() => setInfo(true)} className="flex min-w-0 flex-1 items-center gap-3 text-left" aria-label="Gruppeninfo">
              <GroupAvatar name={group.name} size={40} />
              <div className="min-w-0 flex-1"><div className="truncate font-extrabold">{group.name}</div><div className="text-xs text-neutral-400">{group.members.length} Mitglieder</div></div>
            </button>
            <button onClick={() => setInfo(true)} aria-label="Mitglieder" className="rounded-full p-1.5 hover:bg-neutral-100"><Users className="h-5 w-5" /></button>
          </>
        ) : f && (
          <>
            <Avatar f={f} size={40} />
            <div className="min-w-0 flex-1"><div className="truncate font-extrabold">{f.name}</div><div className="text-xs text-neutral-400">@{f.username}</div></div>
            {f.streak > 0 && <span className="flex items-center gap-0.5 text-sm font-extrabold text-orange-500"><Flame className="h-4 w-4 fill-current" />{f.streak}</span>}
            <button onClick={() => void call.start(f, false)} disabled={call.phase !== 'idle'} aria-label="Sprachanruf" className="rounded-full p-1.5 hover:bg-neutral-100 disabled:opacity-40"><Phone className="h-5 w-5" /></button>
            <button onClick={() => void call.start(f, true)} disabled={call.phase !== 'idle'} aria-label="Videoanruf" className="rounded-full p-1.5 hover:bg-neutral-100 disabled:opacity-40"><Video className="h-5 w-5" /></button>
            <button onClick={() => setMenu(v => !v)} aria-label="Mehr" className="rounded-full p-1.5 hover:bg-neutral-100"><MoreVertical className="h-5 w-5" /></button>
          </>
        )}
        {menu && f && (
          <div className="absolute right-3 top-14 z-10 w-52 animate-pop overflow-hidden rounded-2xl bg-white py-1 shadow-xl ring-1 ring-black/5">
            <button onClick={() => { setMenu(false); setReport({ target: f }); }} className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm font-semibold hover:bg-neutral-50"><Flag className="h-4 w-4" />Nutzer melden</button>
            <button onClick={() => { setMenu(false); if (confirm(`@${f.username} blockieren?`)) { void s.blockUser(friendId); onBack(); } }} className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm font-semibold text-accent-red hover:bg-neutral-50"><Ban className="h-4 w-4" />Blockieren</button>
          </div>
        )}
      </header>
      <div ref={list} className="no-scrollbar flex-1 space-y-2 overflow-y-auto px-4 py-4">
        {msgs.map(m => {
          const a = author(m);
          return (
            <div key={m.id} className={`flex animate-pop flex-col ${m.from === 'me' ? 'items-end' : 'items-start'}`}>
              {group && m.from === 'them' && <span className="mb-0.5 text-[11px] font-bold text-violet-500">{a?.name ?? 'Unbekannt'}</span>}
              {bubble(m)}
              <span className="mt-0.5 flex items-center gap-1.5 text-[10px] text-neutral-400">{clock(m.ts)}
                {sent(m) && <button onClick={() => setSel(sel === m.id ? null : m.id)} aria-label="Nachrichtenoptionen" aria-expanded={sel === m.id} className="rounded p-0.5 hover:text-violet-500"><MoreHorizontal className="h-3.5 w-3.5" /></button>}
              </span>
              {sel === m.id && (
                <div role="menu" className="mt-1 flex flex-wrap gap-1.5 text-xs font-bold">
                  {m.text && <button role="menuitem" onClick={() => { void navigator.clipboard?.writeText(m.text!); setSel(null); }} className="flex items-center gap-1 rounded-full bg-neutral-100 px-3 py-1.5"><Copy className="h-3.5 w-3.5" />Kopieren</button>}
                  {m.from === 'me' && <button role="menuitem" onClick={() => void remove(m, 'all')} className="flex items-center gap-1 rounded-full bg-red-500/10 px-3 py-1.5 text-red-500"><Trash2 className="h-3.5 w-3.5" />Für alle löschen</button>}
                  <button role="menuitem" onClick={() => void remove(m, 'me')} className="flex items-center gap-1 rounded-full bg-neutral-100 px-3 py-1.5"><EyeOff className="h-3.5 w-3.5" />Für mich ausblenden</button>
                  {m.from === 'them' && a && <button role="menuitem" onClick={() => { setSel(null); setReport({ msg: m, target: a }); }} className="flex items-center gap-1 rounded-full bg-neutral-100 px-3 py-1.5"><Flag className="h-3.5 w-3.5" />Melden</button>}
                </div>
              )}
            </div>
          );
        })}
        {msgs.length === 0 && <p className="py-10 text-center text-sm text-neutral-400">Noch keine Nachrichten. Schreib etwas oder sende ein Foto.</p>}
        {isTyping && (
          <div className="flex w-14 items-center justify-center gap-1 rounded-2xl rounded-bl-md bg-neutral-100 py-3" aria-label="Tippt">
            {[0, 150, 300].map(d => <span key={d} className="h-2 w-2 animate-bounce rounded-full bg-neutral-400" style={{ animationDelay: `${d}ms` }} />)}
          </div>
        )}
      </div>
      {uploading && <p role="status" className="px-4 pb-1 text-xs font-semibold text-violet-500">Wird hochgeladen …</p>}
      {err && <p role="alert" className="mx-3 mb-1 rounded-xl bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-500">{err}</p>}
      <div className="flex items-center gap-2 border-t px-3 py-3">
        <input ref={file} type="file" hidden accept="image/*,video/*,audio/*,application/pdf,text/plain" onChange={e => { void onFile(e.target.files?.[0]); e.target.value = ''; }} />
        <button disabled={uploading} onClick={() => file.current?.click()} aria-label="Medien oder Datei senden" title="Foto, Video, Audio oder PDF senden" className="rounded-full bg-neutral-100 p-2.5 disabled:opacity-40"><Paperclip className="h-5 w-5" /></button>
        {f && (
          <>
            <button disabled={!s.lastSnap} onClick={() => s.lastSnap && s.sendSnap([friendId], s.lastSnap, { ephemeral: eph, toStory: false })}
              aria-label="Letzten Snap senden" title={s.lastSnap ? 'Letzten Snap senden' : 'Noch kein Snap aufgenommen'} className="rounded-full bg-neutral-100 p-2.5 disabled:opacity-40"><ImageIcon className="h-5 w-5" /></button>
            <button onClick={() => setEph(e => !e)} aria-pressed={eph} aria-label="Nach dem Öffnen ausblenden" title="Nach dem Öffnen ausblenden"
              className={`rounded-full p-2.5 ${eph ? 'bg-accent-red text-white' : 'bg-neutral-100'}`}><EyeOff className="h-5 w-5" /></button>
          </>
        )}
        <input value={text} onChange={e => setText(e.target.value)} onKeyDown={e => e.key === 'Enter' && submit()} placeholder="Nachricht senden" maxLength={2000} enterKeyHint="send" autoComplete="off" className="min-w-0 flex-1 rounded-full bg-neutral-100 px-4 py-2.5 text-sm outline-none" />
        <button onClick={submit} aria-label="Senden" className="rounded-full bg-snap p-2.5"><Send className="h-5 w-5" /></button>
      </div>
      {report && <ReportModal friend={report.target} message={report.msg} onClose={() => setReport(null)} />}
      {peek?.snap && <SnapPeek snap={peek.snap} seconds={peek.ephemeral && peek.from === 'them' ? 6 : null} onClose={closePeek} allowSave={peek.from === 'me' || !peek.ephemeral} />}
      {info && group && <GroupModal group={group} onClose={() => setInfo(false)} onLeft={onBack} />}
    </div>
  );
}
