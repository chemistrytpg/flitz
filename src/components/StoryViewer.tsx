import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { Bookmark, Download, Pause, Play, X } from 'lucide-react';
import { downloadImage } from '../lib/image';
import { ago } from '../lib/time';
import { useStore } from '../store';
import Avatar from './Avatar';
import SnapFace from './SnapFace';

const DURATION = 5000;
const stop = (e: PointerEvent) => e.stopPropagation();

export default function StoryViewer({ startAuthor, onClose }: { startAuthor: string; onClose: () => void }) {
  const { stories, friends, markStorySeen, saveMemory } = useStore();
  const [note, setNote] = useState<string | null>(null);
  const [queue] = useState(() => { const ids = stories.map(s => s.authorId); return ids.slice(ids.indexOf(startAuthor)); });
  const [a, setA] = useState(0);
  const [i, setI] = useState(0);
  const [p, setP] = useState(0);
  const [held, setHeld] = useState(false);
  const [paused, setPaused] = useState(false);
  const downAt = useRef(0);
  const story = stories.find(s => s.authorId === queue[a])!;
  const author = queue[a] === 'me' ? { name: 'Meine Story', emoji: '😎', color: '#FFFC00' } : friends.find(f => f.id === queue[a])!;
  const item = story.items[i];

  const next = () => {
    setP(0);
    if (i < story.items.length - 1) setI(i + 1);
    else if (a < queue.length - 1) { setA(a + 1); setI(0); }
    else onClose();
  };
  const prev = () => {
    if (p > 0.15 || (i === 0 && a === 0)) { setP(0); return; }
    if (i > 0) { setI(i - 1); setP(0); return; }
    const pa = stories.find(s => s.authorId === queue[a - 1])!;
    setA(a - 1); setI(pa.items.length - 1); setP(0);
  };

  useEffect(() => { markStorySeen(queue[a]); }, [a]);
  useEffect(() => {
    if (held || paused) return;
    const t = setInterval(() => setP(v => v + 50 / DURATION), 50);
    return () => clearInterval(t);
  }, [held, paused]);
  useEffect(() => { if (p >= 1) next(); }, [p]);

  const down = () => { downAt.current = Date.now(); setHeld(true); };
  const up = (e: PointerEvent<HTMLDivElement>) => {
    setHeld(false);
    if (Date.now() - downAt.current < 250) {
      const r = e.currentTarget.getBoundingClientRect();
      if (e.clientX - r.left < r.width * 0.35) prev(); else next();
    }
  };

  return (
    <div className="absolute inset-0 z-40 animate-fade select-none bg-black" onPointerDown={down} onPointerUp={up} onPointerLeave={() => setHeld(false)}>
      {note && <div role="status" className="absolute inset-x-0 bottom-10 z-10 mx-auto w-fit rounded-full bg-white px-4 py-2 text-sm font-bold text-neutral-900">{note}</div>}
      <SnapFace snap={item} className="h-full w-full" emojiClass="text-9xl" />
      <div className="absolute inset-x-0 top-0 bg-gradient-to-b from-black/60 to-transparent px-3 pb-8 pt-3">
        <div className="flex gap-1">
          {story.items.map((it, k) => (
            <div key={it.id} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/35">
              <div className="h-full bg-white" style={{ width: `${k < i ? 100 : k === i ? Math.min(p, 1) * 100 : 0}%` }} />
            </div>
          ))}
        </div>
        <div className="mt-3 flex items-center gap-2 text-white">
          <Avatar f={author} size={36} />
          <div className="min-w-0 flex-1"><div className="truncate text-sm font-extrabold">{author.name}</div><div className="text-xs text-white/70">{ago(item.ts)}</div></div>
          <button onPointerDown={stop} onPointerUp={stop} onClick={() => setPaused(v => !v)} aria-label={paused ? 'Fortsetzen' : 'Pausieren'} className="rounded-full bg-black/40 p-2">{paused ? <Play className="h-5 w-5" /> : <Pause className="h-5 w-5" />}</button>
          {queue[a] === 'me' && item.image && <>
            <button onPointerDown={stop} onPointerUp={stop} onClick={() => downloadImage(item.image!)} aria-label="Auf Gerät speichern" className="rounded-full bg-black/40 p-2"><Download className="h-5 w-5" /></button>
            <button onPointerDown={stop} onPointerUp={stop} onClick={async () => { setNote((await saveMemory(item.image!)) ?? 'In Erinnerungen gespeichert ✓'); setTimeout(() => setNote(null), 2500); }} aria-label="In Erinnerungen speichern" className="rounded-full bg-black/40 p-2"><Bookmark className="h-5 w-5" /></button>
          </>}
          <button onPointerDown={stop} onPointerUp={stop} onClick={onClose} aria-label="Schließen" className="rounded-full bg-black/40 p-2"><X className="h-5 w-5" /></button>
        </div>
      </div>
    </div>
  );
}
